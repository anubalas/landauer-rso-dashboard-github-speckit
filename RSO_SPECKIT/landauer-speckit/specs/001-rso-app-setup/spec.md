# Feature Specification: RSO App Fullstack Setup

**Feature Branch**: `001-rso-app-setup`
**Created**: 2026-05-24
**Status**: Draft
**Input**: User description: "Use React + Vite + TypeScript + Tailwind CSS. AWS Cognito for auth, Lambda + API Gateway for backend, DynamoDB for data. Deploy with SAM."

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Secure Authentication & Role-Based Access (Priority: P1)

As a radiation safety professional (RSO, Reviewer, or Auditor), I can log in through the
Cognito-hosted UI and reach a dashboard that reflects my specific role. The application enforces
RBAC throughout: RSOs have full write access, Reviewers have read + export access, and Auditors
have read-only access with immutable export capability.

**Why this priority**: Authentication and RBAC are the security foundation that every other story
depends on. Without this, no other feature can safely expose compliance data.

**Independent Test**: Deploy the app scaffold with Cognito configured and three test users (one per
role). Verify that each user sees only the navigation items and actions permitted by their role,
and that unauthorized API calls return 403.

**Acceptance Scenarios**:

1. **Given** an unauthenticated user visits the app, **When** they land on any protected route,
   **Then** they are redirected to the Cognito Hosted UI login page.
2. **Given** a valid RSO user logs in, **When** the dashboard loads, **Then** they see full
   navigation (Workers, Doses, Reports, Audit, Users) and all action buttons are enabled.
3. **Given** a valid Reviewer user logs in, **When** the dashboard loads, **Then** they see
   Workers, Doses, and Reports sections; write/submit buttons are absent; no Audit section.
4. **Given** a valid Auditor user logs in, **When** the dashboard loads, **Then** they see
   Workers, Doses, Reports, and Audit (read-only); no write actions are available.
5. **Given** a Reviewer calls `POST /workers` via the API directly, **When** the request is
   processed, **Then** the API returns `403 FORBIDDEN`.
6. **Given** a logged-in user's Cognito session expires, **When** they make an API call,
   **Then** they are silently redirected to re-authenticate without data loss.

---

### User Story 2 - Worker Profile Management (Priority: P2)

As an RSO, I can create and maintain radiation worker profiles. All roles can view worker
profiles and lists. Worker creation and updates are RSO-only and produce an audit trail entry.

**Why this priority**: Worker profiles are the core entity that dose records, reports, and audit
entries attach to. This must exist before dose tracking or reporting is possible.

**Independent Test**: With auth working (US1 complete), an RSO can create a new worker, view
the worker list, update a worker's department, and soft-delete (deactivate) a worker. A
Reviewer can view workers but cannot create or update them.

**Acceptance Scenarios**:

1. **Given** an RSO submits a valid `POST /workers` request, **When** the handler runs,
   **Then** the worker is persisted in DynamoDB, an audit log entry is written in the same
   invocation, and the response is `201` with the worker object.
2. **Given** a Reviewer calls `GET /workers`, **When** the response arrives, **Then** it contains
   the worker list with no write-action links or buttons in the UI.
3. **Given** an RSO updates a worker's `department` via `PUT /workers/{id}`, **When** the
   handler runs, **Then** the change is persisted and an audit log entry captures the before/after
   diff in the same Lambda invocation.
4. **Given** a worker is created with `occupationType=MINOR`, **When** dose records are later
   submitted, **Then** the system applies the minor-specific annual limit (1 mSv per 10 CFR 20.1207).
5. **Given** an RSO deactivates a worker (`active=false`), **When** the worker list is requested,
   **Then** the worker does not appear in the default active-worker listing.

---

### User Story 3 - Dose Record Submission & Tracking (Priority: P3)

As an RSO, I can submit dosimetry badge readings for workers. All roles can view dose history
and annual accumulation totals. The system enforces regulatory limits, warns on potential
breaches, and never allows a correction to overwrite the original record.

**Why this priority**: Dose tracking is the core compliance function of the application and the
primary value delivered to the RSO.

**Independent Test**: With US1 and US2 complete, an RSO can submit a dose record for an existing
worker, view the worker's dose history with annual accumulation, and submit a correction (new
record linked to original, original marked `CORRECTED`). The system warns when accumulated dose
approaches the annual limit.

**Acceptance Scenarios**:

1. **Given** an RSO submits a `POST /workers/{id}/doses` with a valid mSv value, **When** the
   handler runs, **Then** the record is stored with `status=PENDING_REVIEW`, an audit entry is
   written synchronously, and the response is `201`.
2. **Given** submitting a dose record would push the worker's annual accumulation above 50 mSv
   (whole body), **When** the API processes the request, **Then** it returns `422 DOSE_LIMIT_EXCEEDED`
   with `{ projectedAnnualMsv, limitMsv }` unless the RSO includes `?acknowledgeLimit=true`.
3. **Given** a `GET /workers/{id}/doses?periodStart=2026-01&periodEnd=2026-12` request,
   **When** the response arrives, **Then** it includes `annualAccumulationMsv` and `annualLimitMsv`
   in the response envelope.
4. **Given** an RSO submits a correction for a dose record, **When** the handler runs, **Then**
   a new record is created with `correctionOf=<original-id>`, the original record's `status` is
   updated to `CORRECTED`, and two audit entries are written (one per record) synchronously.
5. **Given** a Reviewer views the dose history UI, **When** the page loads, **Then** no
   "Submit" or "Correct" buttons are rendered.
6. **Given** dose values are stored, **When** retrieved by any client, **Then** values are
   always in millisieverts (mSv) with no unit conversion ambiguity.

---

### User Story 4 - Regulatory Report Generation & Export (Priority: P4)

As an RSO, I can generate regulatory reports (NRC Annual, State Annual, Incident, Termination)
for a specified period and worker set. Reports include a SHA-256 checksum, are stored in S3,
and can be exported by all roles. The checksum enables tamper detection.

**Why this priority**: Report generation is a direct regulatory obligation and the primary
output artifact of the RSO system. It depends on workers and dose records being in place.

**Independent Test**: With US1–US3 complete, an RSO can trigger `POST /reports` for an NRC Annual
report, poll the `GET /reports/{id}` endpoint until `status=FINALIZED`, verify the SHA-256 checksum
is present in the metadata, and download the report via the presigned S3 URL.

**Acceptance Scenarios**:

1. **Given** an RSO submits `POST /reports` with valid period and worker IDs, **When** the
   Lambda generates the report, **Then** the PDF/JSON is stored in S3 with SSE-KMS, a SHA-256
   checksum is computed and stored in DynamoDB, and the report `status` transitions to `FINALIZED`.
2. **Given** any role calls `GET /reports/{id}`, **When** the response arrives, **Then** it
   includes `sha256Checksum`, `generatedAt`, `workerCount`, and a presigned `downloadUrl` (30 min TTL).
3. **Given** a Reviewer calls `POST /reports`, **When** the API processes the request,
   **Then** it returns `403 FORBIDDEN`.
4. **Given** a `FINALIZED` report is downloaded and its SHA-256 hash is recomputed by the
   client, **When** compared to `sha256Checksum` from the API, **Then** the hashes match
   (tamper detection verification).
5. **Given** the report generation Lambda fails mid-execution, **When** the error is caught,
   **Then** the report status is set to `DRAFT` (not left in an unknown state) and an alarm
   is fired to CloudWatch.

---

### User Story 5 - Audit Trail Access (Priority: P5)

As an RSO or Auditor, I can view the complete, immutable audit trail for any entity (worker,
dose record, report, or user). Audit entries show who did what, when, and from which role.

**Why this priority**: Audit access is a compliance requirement and may be requested during
regulatory inspections. It does not block any earlier story but completes the compliance picture.

**Independent Test**: With US1–US4 complete, an Auditor can view the full audit trail for a
worker created in US2, see the dose submission entries from US3, and verify the report generation
entry from US4. The audit entries are read-only and cannot be modified through any API endpoint.

**Acceptance Scenarios**:

1. **Given** an Auditor calls `GET /audit/WORKER/{id}`, **When** the response arrives, **Then**
   it contains all audit entries for that worker in chronological order with `actorId`, `actorRole`,
   `action`, `timestamp`, and `changes` (for UPDATE actions).
2. **Given** a Reviewer calls `GET /audit`, **When** the API processes the request, **Then**
   it returns `403 FORBIDDEN`.
3. **Given** an RSO calls `GET /audit` with `action=ROLE_CHANGE`, **When** the response arrives,
   **Then** it returns only role-change events, confirming privilege escalation is tracked.
4. **Given** an automated process attempts to delete an audit log entry in DynamoDB, **When**
   the delete is attempted, **Then** it is rejected by IAM table-level policy (no application
   code path exposes delete functionality for audit records).

---

### Edge Cases

- What happens when a dose submission has `doseValueMsv=0`? System accepts it (valid; no exposure recorded).
- How does the system handle a Cognito token with no group claim? Returns `403 FORBIDDEN`; user must be assigned a role.
- What if DynamoDB is temporarily unavailable during a dose submission? Lambda returns `500 INTERNAL_ERROR`; no partial audit entry is committed.
- What if a worker has records spanning both employment and post-employment periods? The period filter in `GET /doses` correctly scopes to the requested date range regardless of worker status.
- What if the same badge vendor ID is submitted twice for the same period? System detects duplicate `vendorBadgeId+period+workerId` combination and returns `409 CONFLICT`.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: System MUST authenticate all users via AWS Cognito User Pool before granting access to any protected route or API endpoint.
- **FR-002**: System MUST enforce RBAC with three roles (RSO, Reviewer, Auditor) derived from Cognito Group membership embedded in the JWT.
- **FR-003**: System MUST write an audit log entry synchronously within the same Lambda invocation for every Create, Update, Delete, Export, Login, and Role Change action on compliance entities.
- **FR-004**: System MUST store all dosimetry data encrypted at rest using AWS KMS customer-managed keys (AES-256).
- **FR-005**: System MUST prevent PII (name, email, dose values) from appearing in application logs or CloudWatch log streams.
- **FR-006**: System MUST reject dose submissions that would cause annual limit breach unless the RSO explicitly acknowledges the override via `?acknowledgeLimit=true`.
- **FR-007**: System MUST include a SHA-256 checksum and generation timestamp in every regulatory report; the checksum MUST be stored in DynamoDB separately from the report file.
- **FR-008**: System MUST store all dose values internally in millisieverts (mSv); unit conversion to millirem for display is done at the presentation layer only.
- **FR-009**: Regulatory dose limits MUST be encoded as named constants (referencing 10 CFR 20 citations); no magic numbers in dose comparison logic.
- **FR-010**: System MUST emit structured JSON logs (not raw `console.log`) from every Lambda function using AWS Lambda Powertools logger.
- **FR-011**: System MUST enable AWS X-Ray tracing on all Lambda functions and API Gateway stages.
- **FR-012**: System MUST configure CloudWatch Alarms for error rate > 1%, API latency p99 > 2s, and any failed compliance-write operation.
- **FR-013**: System MUST support data retention enforcement: dose records MUST NOT be deletable until the regulatory minimum retention period has passed and RSO approves.

### Key Entities *(include if feature involves data)*

- **Worker**: Occupationally exposed individual; tracked by department, occupation type, and employment dates.
- **DoseRecord**: Individual dosimetry measurement for a worker in a monitoring period; supports corrections via immutable linkage.
- **AuditLog**: Immutable, append-only record of every compliance-significant system action.
- **RegulatoryReport**: Generated compliance document with SHA-256 integrity guarantee; stored in S3.
- **UserProfile**: Application-layer user profile linked to Cognito sub; stores role and last login.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: All five user stories are independently deployable and testable; each can be demoed in isolation without requiring later stories.
- **SC-002**: Unit test coverage ≥ 100% for all `domain/` modules (dose-accumulator, alara-checker, regulatory-limits, units); overall coverage ≥ 80%.
- **SC-003**: API p99 latency < 2 s for all read endpoints under normal load (per constitution Principle V alarm threshold).
- **SC-004**: Zero TypeScript type errors (`tsc --noEmit`) and zero ESLint violations in CI on every PR.
- **SC-005**: SAM stack deploys to a fresh AWS account in under 15 minutes with `sam deploy --guided`.
- **SC-006**: An Auditor can retrieve the full audit trail for any entity created during the setup, confirming every write action was captured synchronously.

## Visual Design Specification

Derived from `landauer-screenshot.png` — the target UI reference.
All frontend components MUST match these specifications exactly.
Values marked *(confirmed)* are directly read from the screenshot;
values marked *(inferred)* align with Landauer brand guidelines visible
in the screenshot.

### Color Palette

```
--color-brand-navy:        #002855   /* Header background, sidebar, headings (confirmed) */
--color-brand-orange:      #F47920   /* Primary CTA buttons, today indicator (confirmed) */
--color-brand-orange-dark: #E06820   /* Button hover state (inferred) */

--color-surface-page:      #F2F4F7   /* Page background — light blue-gray (confirmed) */
--color-surface-card:      #FFFFFF   /* Card / panel background (confirmed) */
--color-surface-subheader: #F8F9FA   /* Sub-nav / filter bar background (confirmed) */

--color-border-card:       #E2E6EA   /* Card border (confirmed) */
--color-border-subheader:  #DDE1E6   /* Sub-nav bottom border (inferred) */

--color-text-primary:      #1A1A2E   /* Primary body text (confirmed) */
--color-text-secondary:    #6C757D   /* Secondary / meta text (confirmed) */
--color-text-muted:        #9AA0A6   /* Timestamps, table column headers (confirmed) */
--color-text-on-navy:      #FFFFFF   /* Text on dark navy surfaces (confirmed) */

--color-status-pending:    #F5A623   /* Amber — pending review (left accent + badge, confirmed) */
--color-status-confirmed:  #28A745   /* Green — confirmed / normal dose (inferred) */
--color-status-corrected:  #6C757D   /* Gray — corrected / superseded record (inferred) */
--color-status-critical:   #DC3545   /* Red — dose limit breach / alarm (inferred) */
--color-status-disputed:   #6F42C1   /* Purple — disputed record (inferred) */
```

Tailwind custom token names (used throughout component classes):
`brand-navy`, `brand-orange`, `surface-page`, `surface-card`,
`border-card`, `text-primary`, `text-secondary`, `text-muted`,
`status-pending`, `status-confirmed`, `status-corrected`,
`status-critical`, `status-disputed`.

### Typography

```
Font family: 'Inter', 'Segoe UI', Arial, sans-serif
                                    /* System stack matching screenshot weight/spacing */

Header brand wordmark:  18px, weight 700, #FFFFFF
Page section heading:   16px, weight 600, #002855
Card title / name:      14px, weight 600, #1A1A2E
Card body / label:      13px, weight 400, #6C757D
Status badge text:      11px, weight 600, UPPERCASE, letter-spacing 0.5px
Table column header:    12px, weight 600, UPPERCASE, #9AA0A6
Timestamp / meta:       12px, weight 400, #9AA0A6
Button label:           13px, weight 600, #FFFFFF (primary) / #002855 (secondary)
```

### Header

```
Height:           48px
Background:       #002855 (no gradient, flat)
Left content:     "LANDAUER" wordmark — white, 18px bold, left-padding 20px
Right content:    Orange pill button (#F47920), height 32px, border-radius 16px,
                  padding 0 20px, white 13px bold label
                  (e.g., "ORDER BADGES" or context-specific CTA)
No bottom shadow — clean edge separates from sub-nav
```

### Sub-Navigation / Filter Bar

```
Height:           36px
Background:       #F8F9FA
Bottom border:    1px solid #DDE1E6
Content:          Text links 13px; active link: #002855 weight 600;
                  inactive link: #6C757D weight 400
Left padding:     20px
```

### Record Cards (Left-Accent List Items)

Matches the main content list in the screenshot — used for WorkerList,
DoseHistoryTable, AuditLogTable, and ReportsList.

```
Background:       #FFFFFF
Border:           1px solid #E2E6EA
Border-radius:    4px
Left accent bar:  4px wide, full card height, color = status color token
                  (amber for PENDING_REVIEW, green for CONFIRMED,
                   gray for CORRECTED, red for CRITICAL)
Padding:          12px 16px 12px 20px (extra left for accent bar clearance)
Vertical gap:     6px between cards
Box shadow:       0 1px 3px rgba(0, 0, 0, 0.07) — very subtle depth
Hover:            background #F8F9FA (no border change)
```

### Status Badges (Pill Labels)

```
Border-radius:    12px
Padding:          2px 10px
Font:             11px, weight 600, uppercase
Gap from text:    8px right-aligned in card

PENDING_REVIEW:   bg #FFF3CD, text #856404, border 1px solid #FFECB5
CONFIRMED:        bg #D4EDDA, text #155724, border 1px solid #C3E6CB
CORRECTED:        bg #E2E3E5, text #6C757D, border 1px solid #D6D8DB
CRITICAL:         bg #F8D7DA, text #721C24, border 1px solid #F5C6CB
DISPUTED:         bg #E8E1F5, text #4A2C8A, border 1px solid #D6C9EF
```

### Mini Calendar Widget

Visible in the top-right of the filter/date-selection area.

```
Width:            240px
Background:       #FFFFFF
Border:           1px solid #E2E6EA
Border-radius:    4px
Box shadow:       0 2px 8px rgba(0,0,0,0.10)
Padding:          12px

Header row:       Month + Year label — 13px, weight 600, #002855
                  Prev/Next chevrons — 16px, #6C757D, hover #002855
Day abbreviations: Su Mo Tu We Th Fr Sa — 11px, #9AA0A6, uppercase, centered
Date cells:       28×28px, centered, 13px, #1A1A2E
                  Border-radius: 50% (circles)
Today:            #F47920 circle fill, white text
Selected date:    #002855 circle fill, white text
In-range dates:   rgba(0,40,85,0.08) background, no circle
Disabled dates:   #9AA0A6, cursor not-allowed
```

### Buttons

```
Primary (orange CTA):
  background: #F47920   text: #FFFFFF   border: none
  border-radius: 4px    padding: 8px 16px   font: 13px weight 600
  hover: background #E06820
  disabled: opacity 0.5, cursor not-allowed

Secondary (outlined):
  background: transparent   text: #002855   border: 1px solid #002855
  border-radius: 4px        padding: 8px 16px   font: 13px weight 600
  hover: background rgba(0,40,85,0.06)

Destructive:
  background: #DC3545   text: #FFFFFF
  (same sizing as primary; used only for irreversible actions)

Pill (header CTA):
  Same as Primary but border-radius: 16px   padding: 0 20px   height: 32px
```

### Page Layout

```
Max content width:   1200px, horizontally centered
Page background:     #F2F4F7
Main area padding:   24px left/right, 20px top
Card list container: full width of content area
Sidebar (if used):   220px wide, #002855 bg, white text
```

### Spacing Scale (Tailwind extensions)

```
gap-card:   6px   (between list cards)
p-card:     12px 16px (card internal padding)
p-page:     24px (page horizontal padding)
```

### Visual Fidelity Rules

- Header MUST be exactly `#002855` — no other navy shade is acceptable.
- Orange CTA MUST be `#F47920` — no substitution with Tailwind's built-in orange scale.
- Card left accent MUST be exactly 4px wide and span the full card height.
- Status badge colors MUST match the table above exactly — do not use Tailwind default
  `yellow-*`, `green-*`, etc. — use the custom token classes.
- Calendar selected-date circles MUST use `#002855` fill (not orange).
- Today indicator MUST use `#F47920` (not navy).
- All font sizes are in `px`; configure Tailwind `fontSize` to match these values.
- Card box-shadow MUST be subtle (`0 1px 3px rgba(0,0,0,0.07)`) — no heavy elevation.
- No border-radius above `4px` except pill buttons (`16px`) and badge chips (`12px`).

## Assumptions

- Users have an AWS account with sufficient IAM permissions for SAM deployment (Lambda, API Gateway, Cognito, DynamoDB, S3, CloudWatch, X-Ray, KMS).
- Mobile support is out of scope for this initial setup; the SPA targets modern desktop browsers (Chrome 120+, Firefox 120+, Safari 17+).
- The Cognito Hosted UI is acceptable for the initial login experience; a custom login UI is a future enhancement.
- A single AWS region (us-east-1) is assumed for initial deployment; multi-region is out of scope.
- Email-based identity is assumed; SSO/SAML federation is a future enhancement.
- The initial deployment targets a development environment; production hardening (WAF, Shield) is a follow-on feature.
