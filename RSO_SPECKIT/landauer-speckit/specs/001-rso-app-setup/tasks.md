---
description: "Task list for RSO App Fullstack Setup"
---

# Tasks: RSO App Fullstack Setup

**Input**: Design documents from `specs/001-rso-app-setup/`
**Prerequisites**: plan.md ✅ spec.md ✅ research.md ✅ data-model.md ✅ contracts/ ✅ quickstart.md ✅

**Tests**: Compliance-critical paths (domain/, auth middleware, audit writer) follow TDD —
tests are written FIRST (numbered before their implementation tasks) and MUST FAIL before
implementation begins. This ordering is enforced in task numbers, not only in the notes.

**Organization**: Tasks grouped by user story; each story is independently deployable and testable.

## Format: `[ID] [P?] [Story?] Description`

- **[P]**: Can run in parallel (different files, no shared dependencies)
- **[Story]**: Which user story (US1–US5)
- Exact file paths included in all implementation tasks

---

## Phase 1: Setup (Project Initialization)

**Purpose**: Scaffold both frontend and backend projects with all tooling configured.

- [ ] T001 Initialize frontend Vite + React 18 + TypeScript project in `frontend/` (`npm create vite@latest frontend -- --template react-ts`)
- [ ] T002 [P] Install and configure Tailwind CSS 3 in `frontend/` (`tailwind.config.ts`, `frontend/src/index.css`)
- [ ] T003 [P] Configure strict TypeScript in `frontend/tsconfig.json` (`"strict":true`, `"exactOptionalPropertyTypes":true`, path alias `@/→src/`)
- [ ] T004 Initialize Node.js 20 TypeScript project in `backend/` (`npm init`, `ts-jest`, `@types/node`)
- [ ] T005 [P] Configure TypeScript in `backend/tsconfig.json` (`"strict":true`, `"module":"commonjs"`, `"target":"ES2022"`)
- [ ] T006 Create SAM template skeleton in `backend/template.yaml` (Globals, Metadata, Outputs stubs)
- [ ] T007 [P] Configure ESLint + Prettier in `frontend/` and `backend/` (`@typescript-eslint/recommended`, `react-hooks/exhaustive-deps`, **`"no-console":"error"`** in both configs)
- [ ] T008 [P] Configure Vitest in `frontend/vite.config.ts` with coverage via `@vitest/coverage-v8` (80% overall, 100% `src/domain/`)
- [ ] T009 [P] Configure Jest + ts-jest in `backend/jest.config.ts` with coverage thresholds (80% overall, 100% `src/domain/` + `src/audit/`)
- [ ] T010 [P] Create `.github/workflows/ci.yml` CI pipeline skeleton (6 stages per constitution gates)

**Checkpoint**: Both projects build with `tsc --noEmit`; ESLint reports zero errors (including no-console); `sam validate` passes on skeleton template.

---

## Phase 1.5: Design System Primitives

**Purpose**: Configure Landauer brand tokens and build shared UI primitives that ALL
story-level components depend on. MUST complete before any page or feature component is built.

- [ ] T117 Configure Tailwind design system in `frontend/tailwind.config.ts` with exact Landauer tokens: brand colors (`#002855`, `#F47920`), surface/border/text tokens, status colors (pending `#F5A623`, confirmed `#28A745`, critical `#DC3545`, corrected `#6C757D`, disputed `#6F42C1`), custom font sizes (`text-card-title: 14px`, `text-card-body: 13px`, `text-badge: 11px`), spacing extensions (`gap-card: 6px`, `p-card`), and Inter font family
- [ ] T118 [P] Implement `AppHeader` component in `frontend/src/components/layout/AppHeader.tsx` — 48px tall, `#002855` background, white "LANDAUER" wordmark at 18px/700, orange pill CTA button (`#F47920`, border-radius 16px, height 32px) right-aligned; write RTL test in `frontend/tests/unit/components/layout/AppHeader.test.tsx`
- [ ] T119 [P] Implement `LeftAccentCard` primitive in `frontend/src/components/ui/LeftAccentCard.tsx` — white background, 1px `#E2E6EA` border, 4px-wide full-height left accent bar (color via `accentColor` prop), `0 1px 3px rgba(0,0,0,0.07)` shadow, hover `#F8F9FA`; write RTL test in `frontend/tests/unit/components/ui/LeftAccentCard.test.tsx`
- [ ] T120 [P] Implement `StatusBadge` component in `frontend/src/components/ui/StatusBadge.tsx` — pill shape (border-radius 12px), 11px/600/uppercase text; all five variants (PENDING_REVIEW, CONFIRMED, CORRECTED, CRITICAL, DISPUTED) with exact bg/text/border colors from spec; write RTL test in `frontend/tests/unit/components/ui/StatusBadge.test.tsx`
- [ ] T121 [P] Implement `MiniCalendar` widget in `frontend/src/components/ui/MiniCalendar.tsx` — 240px wide, white card (`#002855` month header, `#F47920` today circle, `#002855` selected circle, `rgba(0,40,85,0.08)` in-range fill), prev/next navigation, `onDateSelect` + `onRangeSelect` callbacks; write RTL test in `frontend/tests/unit/components/ui/MiniCalendar.test.tsx`

**Checkpoint**: `npm run dev` renders the AppHeader in Landauer navy; a LeftAccentCard with amber accent matches the screenshot card style; all four primitive tests pass.

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: Shared infrastructure that MUST be complete before any user story can be implemented.

**⚠️ CRITICAL**: No user story work can begin until this phase is complete.
**⚠️ TDD GATE**: For all tasks marked *(TDD: tests first)*, the test file MUST exist and FAIL before the corresponding implementation task begins. Task numbers reflect this order.

- [ ] T011 Implement shared TypeScript entity interfaces in `frontend/src/types/index.ts` (Worker, DoseRecord, Report, **AuditLog**, UserProfile, ApiResponse, ApiError)
- [ ] T012 [P] Implement shared DynamoDB item types and key builders in `backend/src/models/keys.ts` (PK/SK patterns, GSI key generators)
- [ ] T013 [P] Write 100% unit tests for `frontend/src/domain/regulatory-limits.ts` in `frontend/tests/unit/domain/regulatory-limits.test.ts` *(TDD: tests first — implementation is T017)*
- [ ] T014 [P] Write 100% unit tests for `backend/src/domain/regulatory-limits.ts` in `backend/tests/unit/domain/regulatory-limits.test.ts` *(TDD: tests first — implementation is T017)*
- [ ] T015 [P] Write 100% unit tests for `frontend/src/domain/units.ts` in `frontend/tests/unit/domain/units.test.ts` *(TDD: tests first — implementation is T018)*
- [ ] T016 [P] Write 100% unit tests for `backend/src/domain/units.ts` in `backend/tests/unit/domain/units.test.ts` *(TDD: tests first — implementation is T018)*
- [ ] T017 [P] Implement regulatory dose-limit constants in `frontend/src/domain/regulatory-limits.ts` AND `backend/src/domain/regulatory-limits.ts` (10 CFR 20 citations; depends on T013–T014 FAILING)
- [ ] T018 [P] Implement unit conversion utilities in `frontend/src/domain/units.ts` AND `backend/src/domain/units.ts` (mSv ↔ mrem; depends on T015–T016 FAILING)
- [ ] T019 Create DynamoDB client singleton in `backend/src/db/dynamodb-client.ts` (`@aws-sdk/client-dynamodb` v3, env-based endpoint for local)
- [ ] T020 Implement Lambda Powertools structured logger in `backend/src/middleware/logger.ts` (JSON output, no PII fields, request-id correlation)
- [ ] T021 [P] Implement Lambda Powertools X-Ray tracer in `backend/src/middleware/tracer.ts`
- [ ] T022 [P] Implement Lambda Powertools custom metrics emitter in `backend/src/middleware/metrics.ts` (namespace `LandauerRSO/<env>`)
- [ ] T023 Implement error-handler middleware in `backend/src/middleware/error-handler.ts` (standard `ApiError` envelope, structured log on catch)
- [ ] T024 [P] Implement response-envelope helper in `backend/src/middleware/response.ts` (`{ data, meta: { requestId, timestamp } }`)
- [ ] T025 Write unit tests for `backend/src/middleware/error-handler.ts` in `backend/tests/unit/middleware/error-handler.test.ts`
- [ ] T026 Write 100% unit tests for `backend/src/audit/audit-writer.ts` in `backend/tests/unit/audit/audit-writer.test.ts` *(TDD: tests first — implementation is T027)* (`aws-sdk-client-mock`)
- [ ] T027 Implement synchronous audit-log writer in `backend/src/audit/audit-writer.ts` (DynamoDB PutItem, no async, no fire-and-forget; depends on T026 FAILING)
- [ ] T028 Create `backend/scripts/create-local-table.sh` (local DynamoDB table + GSIs via AWS CLI against `localhost:8000`)
- [ ] T029 [P] Implement `UserProfile` DynamoDB model + key builder in `backend/src/models/user-profile.ts`
- [ ] T030 [P] Write 100% unit tests for `backend/src/domain/retention-enforcer.ts` in `backend/tests/unit/domain/retention-enforcer.test.ts` *(TDD: tests first — implementation is T031; tests premature-deletion rejection, 3-year minimum, RSO-approval gate)*
- [ ] T031 Implement `retention-enforcer.ts` domain module in `backend/src/domain/retention-enforcer.ts` (calculates minimum retention date per 10 CFR 20.2106, returns `{ retentionMet: boolean, earliestDeletionDate }` ; called by WorkerService.deactivate and DoseService.delete; depends on T030 FAILING)
- [ ] T032 [P] Add CloudWatch Alarms to `backend/template.yaml` (Lambda error rate > 1%, API latency p99 > 2 s, failed compliance-write zero-tolerance alarm on audit DynamoDB write errors)

**Checkpoint**: Foundation ready — domain constants + audit writer + retention enforcer have 100% test coverage; CloudWatch Alarms declared; logger wired. User story work can begin in parallel.

---

## Phase 3: User Story 1 — Secure Authentication & Role-Based Access (Priority: P1) 🎯 MVP

**Goal**: All three roles log in via Cognito; RBAC enforced on every API route and frontend component; privilege escalation requires a second RSO approver.

**Independent Test**: Three Cognito test users (RSO, Reviewer, Auditor) log in; role-specific navigation renders; unauthorized API calls return 403; role-change attempt without second-approver returns 403.

### Tests for User Story 1 *(TDD — write these FIRST, ensure they FAIL before implementation)*

- [ ] T033 [P] [US1] Write unit tests for RBAC middleware in `backend/tests/unit/middleware/rbac.test.ts` (all three roles, missing/invalid token, unauthorized role → 403)
- [ ] T034 [P] [US1] Write unit tests for JWT auth middleware in `backend/tests/unit/middleware/auth.test.ts` (valid token, expired token, missing group claim → 403)
- [ ] T035 [P] [US1] Write unit tests for second-approver validation in `backend/tests/unit/middleware/role-change-approver.test.ts` (valid second token, same-user token rejected, missing token → 403, valid escalation succeeds)

### Implementation for User Story 1

- [ ] T036 [US1] Implement JWT auth middleware using `aws-jwt-verify` in `backend/src/middleware/auth.ts` (Cognito JWKS validation, sub + groups extraction; depends on T034 FAILING)
- [ ] T037 [US1] Implement RBAC middleware in `backend/src/middleware/rbac.ts` (per-route role allow-list, `403` on violation, logs denied attempts; depends on T033 FAILING)
- [ ] T038 [US1] Implement second-approver role-change validation in `backend/src/middleware/role-change-approver.ts` (validates `X-Approver-Token` header, rejects same-user approval, writes audit entry; depends on T035 FAILING)
- [ ] T039 [US1] Implement health handler (public, no auth) in `backend/src/handlers/health.ts`
- [ ] T040 [US1] Add Cognito User Pool + three Groups (RSO, Reviewer, Auditor) + App Client to `backend/template.yaml`
- [ ] T041 [US1] Add API Gateway HTTP API + Cognito JWT Authorizer to `backend/template.yaml`
- [ ] T042 [US1] Add `/health` route (no auth) and base route config to `backend/template.yaml`
- [ ] T043 [US1] Implement minimal `GET /users/me` and `GET /users/{id}` in `backend/src/handlers/users.ts` (auth context load — checks `UserProfile.active`; full user management deferred to Polish)
- [ ] T044 [US1] Implement Cognito auth service in `frontend/src/services/auth-service.ts` (`@aws-amplify/auth` token management, redirect to Hosted UI)
- [ ] T045 [US1] Implement `useAuth` hook in `frontend/src/hooks/useAuth.ts` (current user, role, login, logout, token refresh)
- [ ] T046 [US1] Create `ProtectedRoute` component in `frontend/src/components/auth/ProtectedRoute.tsx` (redirects unauthenticated users to Cognito Hosted UI)
- [ ] T047 [US1] Create `LoginPage` in `frontend/src/pages/LoginPage.tsx` (Cognito Hosted UI redirect + callback handler)
- [ ] T048 [US1] Create role-aware `AppShell` in `frontend/src/components/layout/AppShell.tsx` — composes `AppHeader` (T118) at top, 36px `#F8F9FA` sub-nav bar with `1px #DDE1E6` bottom border below it, main content area with `#F2F4F7` page background and 24px horizontal padding; nav links gated by role (Audit nav only for RSO + Auditor); write RTL test in `frontend/tests/unit/components/layout/AppShell.test.tsx`
- [ ] T049 [US1] Create `DashboardPage` skeleton in `frontend/src/pages/DashboardPage.tsx` (role-specific summary cards, placeholder data)
- [ ] T050 [US1] Configure React Router v6 Data Router with protected routes in `frontend/src/router.tsx` (lazy-loaded pages, auth loader)
- [ ] T051 [US1] Write component tests for `ProtectedRoute` in `frontend/tests/unit/components/auth/ProtectedRoute.test.tsx` (RTL + mock useAuth)
- [ ] T052 [US1] Write component tests for role-based `AppShell` navigation in `frontend/tests/unit/components/layout/AppShell.test.tsx`

**Checkpoint**: All three roles log in and see role-specific UI; unauthorized API calls return 403; role-change without second-approver rejected; tests pass.

---

## Phase 4: User Story 2 — Worker Profile Management (Priority: P2)

**Goal**: RSOs create, view, update worker profiles. All roles can list and view workers. Every write produces a synchronous audit entry; retention-enforcer gates deletion.

**Independent Test**: RSO creates worker via UI → DynamoDB item + audit entry in same write; Reviewer gets 403 on POST; premature deletion returns 409 with retention date.

### Tests for User Story 2 *(TDD — write these FIRST)*

- [ ] T053 [P] [US2] Write unit tests for `WorkerService` in `backend/tests/unit/services/worker-service.test.ts` (create, get, list, update, soft-delete blocked by retention-enforcer, audit side-effect verified)
- [ ] T054 [P] [US2] Write unit tests for Worker DynamoDB model + mapper in `backend/tests/unit/models/worker.test.ts`

### Implementation for User Story 2

- [ ] T055 [US2] Implement `Worker` DynamoDB model, key builder, and mapper in `backend/src/models/worker.ts`
- [ ] T056 [US2] Implement `WorkerService` (create, get, list active/inactive, update, soft-delete with retention check) in `backend/src/services/worker-service.ts` (calls `audit-writer` + `retention-enforcer` synchronously)
- [ ] T057 [US2] Implement workers Lambda handler (GET/POST `/workers`, GET/PUT `/workers/{id}`) in `backend/src/handlers/workers.ts`
- [ ] T058 [US2] Add workers Lambda function + routes to `backend/template.yaml` SAM config
- [ ] T059 [US2] Implement worker API client functions in `frontend/src/services/api-client.ts` (getWorkers, createWorker, getWorker, updateWorker)
- [ ] T060 [US2] Implement `useWorkers` hook (TanStack Query) in `frontend/src/hooks/useWorkers.ts` (list, get, create mutation, update mutation with optimistic update)
- [ ] T061 [US2] Create `WorkerList` component in `frontend/src/components/workers/WorkerList.tsx` — uses `LeftAccentCard` (T119) with `accentColor` driven by worker active status; `StatusBadge` (T120) for occupationType; 6px gap between cards; sortable and filterable by active status
- [ ] T062 [US2] Create `WorkerForm` component (create + edit) in `frontend/src/components/workers/WorkerForm.tsx` (RSO-only; occupation type selector, date validation)
- [ ] T063 [US2] Create `WorkersPage` in `frontend/src/pages/WorkersPage.tsx` (list + create button gated by RSO role)
- [ ] T064 [US2] Create `WorkerDetailPage` in `frontend/src/pages/WorkerDetailPage.tsx` (profile view + edit form for RSO; read-only card for other roles)
- [ ] T065 [US2] Write component tests for `WorkerForm` in `frontend/tests/unit/components/workers/WorkerForm.test.tsx` (RTL, submit, validation errors)
- [ ] T066 [US2] Write integration test confirming audit log entry written on `POST /workers` in `backend/tests/integration/workers.test.ts` (SAM local + local DynamoDB)

**Checkpoint**: Worker CRUD works; Reviewer blocked on write; audit entries in DynamoDB for every mutation; premature deletion blocked by retention-enforcer.

---

## Phase 5: User Story 3 — Dose Record Submission & Tracking (Priority: P3)

**Goal**: RSOs submit dose records; all roles view history and annual accumulation. System enforces regulatory limits (422 + acknowledge). Corrections link to originals — originals never mutated.

**Independent Test**: Submit 3 dose records across Jan–Mar; verify `annualAccumulationMsv` in GET; submit correction; verify 2 synchronous audit entries; original `status=CORRECTED`.

### Tests for User Story 3 *(TDD — NON-NEGOTIABLE, write these FIRST)*

- [ ] T067 [P] [US3] Write 100% unit tests for `dose-accumulator` in `backend/tests/unit/domain/dose-accumulator.test.ts` *(TDD: tests first — must FAIL before T070)*
- [ ] T068 [P] [US3] Write 100% unit tests for `alara-checker` in `backend/tests/unit/domain/alara-checker.test.ts` *(TDD: tests first — must FAIL before T071)*
- [ ] T069 [P] [US3] Write unit tests for `DoseService` in `backend/tests/unit/services/dose-service.test.ts` (submit, accumulate, limit breach, duplicate badge-id, correction, audit side-effect)

### Implementation for User Story 3

- [ ] T070 [US3] Implement `dose-accumulator` in `backend/src/domain/dose-accumulator.ts` (annual sum by worker + doseType → `{ accumulatedMsv, limitMsv, percentUsed }`; depends on T067 FAILING)
- [ ] T071 [US3] Implement `alara-checker` in `backend/src/domain/alara-checker.ts` (breach at 75%/90%/100%; minor/pregnant worker limits from regulatory-limits.ts; depends on T068 FAILING)
- [ ] T072 [US3] Implement `DoseRecord` DynamoDB model + key builder in `backend/src/models/dose-record.ts`
- [ ] T073 [US3] Implement `DoseService` (submit, list by period, correct, accumulate, vendorBadgeId duplicate check → 409) in `backend/src/services/dose-service.ts` (audit writes synchronous)
- [ ] T074 [US3] Implement doses Lambda handler (GET/POST `/workers/{id}/doses`, POST `/workers/{id}/doses/{id}/corrections`) in `backend/src/handlers/doses.ts`
- [ ] T075 [US3] Add doses Lambda + routes to `backend/template.yaml` SAM config
- [ ] T076 [US3] Implement dose API client functions in `frontend/src/services/api-client.ts` (getDoses, submitDose, submitCorrection)
- [ ] T077 [US3] Implement `useDoses` hook (TanStack Query) in `frontend/src/hooks/useDoses.ts` (list with period params, submit mutation, correction mutation)
- [ ] T078 [US3] Create `AnnualAccumulationBar` in `frontend/src/components/doses/AnnualAccumulationBar.tsx` (renders server-provided `accumulatedMsv`/`limitMsv`; Tailwind color: green ≤ 75% → amber ≤ 90% → red > 90%)
- [ ] T079 [US3] Create `DoseHistoryTable` in `frontend/src/components/doses/DoseHistoryTable.tsx` — each row uses `LeftAccentCard` (T119) with `accentColor` from `StatusBadge` status map; `StatusBadge` (T120) right-aligned in card; `MiniCalendar` (T121) in period-filter dropdown; correction linkage shown as gray italic `→ corrects #<id>` under main text
- [ ] T080 [US3] Create `DoseSubmissionForm` in `frontend/src/components/doses/DoseSubmissionForm.tsx` (RSO-only; mSv input, dose type selector, acknowledge-limit checkbox)
- [ ] T081 [US3] Create `DosesPage` in `frontend/src/pages/DosesPage.tsx` (accumulation bar + history table + submit button gated by role)
- [ ] T082 [US3] Write integration test for dose limit enforcement (`422` + `?acknowledgeLimit=true` flow) in `backend/tests/integration/doses.test.ts`
- [ ] T083 [US3] Write integration test for correction audit trail in `backend/tests/integration/dose-corrections.test.ts` (two synchronous audit entries verified)

**Checkpoint**: Dose submission, accumulation, and correction flow work end-to-end; limit breach returns 422; dose-accumulator and alara-checker have 100% coverage.

---

## Phase 6: User Story 4 — Regulatory Report Generation & Export (Priority: P4)

**Goal**: RSOs generate NRC/State reports with SHA-256 checksums stored in S3; all roles view metadata and download via presigned URL.

**Independent Test**: Trigger POST /reports → poll until FINALIZED → verify sha256Checksum → download → recompute hash → hashes match.

### Tests for User Story 4 *(TDD — write these FIRST)*

- [ ] T084 [P] [US4] Write unit tests for `ReportService` in `backend/tests/unit/services/report-service.test.ts` (SHA-256 correctness, S3 mock, failure → DRAFT status, audit side-effect)

### Implementation for User Story 4

- [ ] T085 [US4] Implement `RegulatoryReport` DynamoDB model + key builder in `backend/src/models/report.ts`
- [ ] T086 [US4] Implement `ReportService` (generate, compute SHA-256, upload to S3 SSE-KMS, store checksum, list, presigned URL, failure → sets status DRAFT) in `backend/src/services/report-service.ts`
- [ ] T087 [US4] Implement reports Lambda handler (POST/GET `/reports`, GET `/reports/{id}`) in `backend/src/handlers/reports.ts`
- [ ] T088 [US4] Add S3 bucket (SSE-KMS, versioning, lifecycle) + reports routes to `backend/template.yaml`
- [ ] T089 [US4] Implement report API client functions in `frontend/src/services/api-client.ts` (generateReport, listReports, getReport)
- [ ] T090 [US4] Implement `useReports` hook (TanStack Query) in `frontend/src/hooks/useReports.ts` (list, get, generate mutation with polling until FINALIZED)
- [ ] T091 [US4] Create `ReportGenerationModal` in `frontend/src/components/reports/ReportGenerationModal.tsx` (period picker, report type selector, worker multi-select; RSO-only)
- [ ] T092 [US4] Create `ReportDetailCard` in `frontend/src/components/reports/ReportDetailCard.tsx` (metadata, checksum display, download button)
- [ ] T093 [US4] Create `ReportsPage` in `frontend/src/pages/ReportsPage.tsx` (report list + generate button gated by RSO role)
- [ ] T094 [US4] Write integration test for report checksum integrity in `backend/tests/integration/reports.test.ts` (SHA-256 round-trip verification)

**Checkpoint**: RSO generates report; SHA-256 checksum stored and returned; presigned URL allows download; Reviewer blocked (403).

---

## Phase 7: User Story 5 — Audit Trail Access (Priority: P5)

**Goal**: RSOs and Auditors query the immutable audit trail; Reviewers blocked; entries are read-only via application code (IAM-enforced).

**Independent Test**: Auditor queries entity audit trail and sees entries accumulated from US2–US4 in chronological order; Reviewer gets 403; no delete endpoint exists.

### Tests for User Story 5 *(TDD — write these FIRST)*

- [ ] T095 [P] [US5] Write unit tests for `AuditLog` model + query builder in `backend/tests/unit/models/audit-log.test.ts` (key construction, query filter params, pagination)

### Implementation for User Story 5

- [ ] T096 [US5] Implement `AuditLog` DynamoDB model + query builder in `backend/src/models/audit-log.ts`
- [ ] T097 [US5] Implement audit Lambda handler (GET `/audit`, GET `/audit/{entityType}/{entityId}`) in `backend/src/handlers/audit.ts` (RSO + Auditor only; no delete endpoint)
- [ ] T098 [US5] Add audit routes (read-only) + IAM policy `Deny dynamodb:DeleteItem` on audit table to `backend/template.yaml`
- [ ] T099 [US5] Implement audit API client functions in `frontend/src/services/api-client.ts` (getEntityAuditTrail, queryAuditLog)
- [ ] T100 [US5] Implement `useAuditLog` hook (TanStack Query) in `frontend/src/hooks/useAuditLog.ts`
- [ ] T101 [US5] Create `AuditLogTable` in `frontend/src/components/audit/AuditLogTable.tsx` — rows use `LeftAccentCard` (T119) with `#6C757D` fixed accent (audit entries are immutable, no status color); `MiniCalendar` (T121) in date-range filter; before/after diff expandable inline; entity-type and action-type filter dropdowns in `#F8F9FA` sub-bar
- [ ] T102 [US5] Create `AuditPage` in `frontend/src/pages/AuditPage.tsx` (RSO + Auditor only; no nav link rendered for Reviewer)
- [ ] T103 [US5] Write integration test verifying Reviewer receives 403 on audit endpoints in `backend/tests/integration/audit.test.ts`
- [ ] T104 [US5] Write cross-story integration test in `backend/tests/integration/audit-cross-story.test.ts` (creates worker [US2], submits dose [US3], generates report [US4]; queries entity audit trail; verifies CREATE/UPDATE/SUBMIT/GENERATE entries all present for each entity)

**Checkpoint**: All audit entries from US2–US4 are queryable in a single entity trail; Reviewer blocked; no delete endpoint; cross-story accumulation verified.

---

## Phase N: Polish & Cross-Cutting Concerns

**Purpose**: Production-readiness, observability hardening, CI enforcement, deployment validation.

- [ ] T105 [P] Configure X-Ray sampling rules and tracing on all Lambda functions in `backend/template.yaml`
- [ ] T106 [P] Wire `LandauerRSO/<env>` custom metrics namespace in `backend/src/middleware/metrics.ts` (dose submissions, report generations, login events, role changes)
- [ ] T107 [P] Complete full users handler in `backend/src/handlers/users.ts` (GET `/users`, PUT `/users/{id}/role` — second-approver middleware T038 already wired) + write service tests in `backend/tests/unit/services/user-service.test.ts`
- [ ] T108 [P] Create user management UI in `frontend/src/components/users/UserList.tsx` and `frontend/src/pages/UsersPage.tsx` (RSO-only; role change with second-approver confirmation dialog)
- [ ] T109 Complete GitHub Actions CI pipeline in `.github/workflows/ci.yml` (all 6 constitution gates: tsc, eslint with no-console, vitest, jest, sam validate, sam build; coverage gates fail-fast)
- [ ] T110 [P] Configure coverage gates in `frontend/vite.config.ts` (80% overall, 100% `src/domain/`) and `backend/jest.config.ts` (80% overall, 100% `src/domain/` + `src/audit/`)
- [ ] T111 [P] Configure `backend/samconfig.toml` for `dev`, `staging`, and `prod` environments
- [ ] T112 [P] Add CloudFront distribution + S3 static hosting bucket for frontend in `backend/template.yaml`
- [ ] T113 [P] Configure k6 or Artillery performance smoke test in `backend/tests/perf/api-latency.js` (p99 < 2 s for GET /workers, GET /workers/{id}/doses, GET /reports; fail CI if breached)
- [ ] T114 Run `quickstart.md` end-to-end validation (local DynamoDB + `sam local start-api` + `npm run dev`; time full `sam deploy --guided` to verify < 15 min; document result in `quickstart.md`)
- [ ] T115 [P] Add RSO-domain dose-display tokens to `frontend/tailwind.config.ts` (accumulation gauge: `dose-safe` ≤ 75% → `dose-warning` ≤ 90% → `dose-critical` > 90%; these extend the brand tokens from T117 — do not duplicate base palette)
- [ ] T116 [P] Add `frontend/src/domain/dose-display.ts` (pure formatting helpers for rendering server-provided `accumulatedMsv`/`limitMsv` values; accumulation math stays server-side per plan.md; write unit tests in `frontend/tests/unit/domain/dose-display.test.ts`)

---

## Dependencies & Execution Order

### Phase Dependencies

- **Setup (Phase 1)**: No dependencies — all tasks parallelizable after T001/T004 scaffolding.
- **Design System (Phase 1.5)**: Depends on T001 (Vite project) and T117 token config. MUST complete before any story component work. T118–T121 can run in parallel after T117.
- **Foundational (Phase 2)**: Depends on Phase 1 completion. **BLOCKS all user stories.**
- **US1 (Phase 3)**: Depends on Phase 2 completion.
- **US2 (Phase 4)**: Depends on Phase 2; can begin in parallel with US1 after Phase 2.
- **US3 (Phase 5)**: Depends on Phase 2; US2 workers needed for meaningful testing.
- **US4 (Phase 6)**: Depends on US3 (dose data required for reports).
- **US5 (Phase 7)**: Handler can be built in parallel from Phase 2; meaningful data arrives after US2–US4.
- **Polish (Phase N)**: Depends on all user stories being complete.

### Critical TDD Execution Order (NON-NEGOTIABLE per constitution Principle IV)

Task numbers enforce the correct TDD order — tests are numbered before their implementations:

```
T013–T016 (domain tests)          → T017–T018 (domain implementation)
T026      (audit-writer tests)     → T027      (audit-writer implementation)
T030      (retention-enforcer test)→ T031      (retention-enforcer implementation)
T033–T035 (auth/rbac/approver tests) → T036–T038 (middleware implementation)
T067–T068 (dose domain tests)     → T070–T071 (dose domain implementation)
T084      (report service tests)   → T086      (report service implementation)
T095      (audit model tests)      → T096      (audit model implementation)
```

**Confirmation step**: After writing each test file, run it and confirm it FAILS before proceeding to the implementation task.

### Parallel Opportunities

- All Phase 1 tasks after T001/T004 can run in parallel.
- All [P]-marked Phase 2 tasks can run in parallel once T011 types are defined.
- Once Phase 2 is complete, US1–US5 can be started in parallel by different developers.
- Within each story: [P]-marked tests run in parallel; implementation proceeds models → services → handlers → UI.

---

## Parallel Example: User Story 3 (Dose Records)

```bash
# Step 1: Launch all TDD tests in parallel (must FAIL before implementation):
Task: T067 — dose-accumulator tests (backend/tests/unit/domain/dose-accumulator.test.ts)
Task: T068 — alara-checker tests   (backend/tests/unit/domain/alara-checker.test.ts)
Task: T069 — DoseService tests     (backend/tests/unit/services/dose-service.test.ts)

# Step 2: Confirm all three test files FAIL (no implementation yet)

# Step 3: Implement domain modules in parallel:
Task: T070 — dose-accumulator.ts
Task: T071 — alara-checker.ts

# Step 4: Implement service → handler → UI sequentially:
Task: T072 → T073 → T074 → T075 → T076–T081 → T082–T083
```

---

## Implementation Strategy

### MVP First (User Story 1 Only)

1. Phase 1: Setup
2. Phase 2: Foundational (CRITICAL — blocks all stories)
3. Phase 3: US1 Auth + RBAC
4. **STOP and VALIDATE**: Three test users log in; RBAC + second-approver block unauthorized actions
5. Deploy to dev; demo to stakeholders

### Incremental Delivery

Each story adds independent value without breaking previous stories:
1. Setup + Foundational → domain constants tested at 100%; alarms + retention enforcer wired
2. US1 → working login, role-based navigation (MVP)
3. US2 → worker CRUD with audit trail + retention enforcement
4. US3 → dose tracking, accumulation, limit enforcement
5. US4 → regulatory report generation with SHA-256 checksum
6. US5 → full audit trail query; cross-story accumulation verified
7. Polish → CI enforcement, perf test, production hardening

---

## Notes

- `[P]` = different files, no incomplete task dependencies — safe to run in parallel
- `[US#]` maps task to specific user story for traceability and independent delivery
- TDD tasks are numbered **before** their implementation tasks — this is intentional
- `frontend/src/domain/` accumulation math renders server-provided values only (see T078, T116)
- All Lambda handlers MUST use `backend/src/middleware/logger.ts` — `console.log` is prohibited and enforced by ESLint `no-console: error` (T007)
- PII (email, name) excluded from all logger calls; KMS encryption enforced in DynamoDB + S3 configs
- Stop at each `**Checkpoint**` to validate the story independently before proceeding
