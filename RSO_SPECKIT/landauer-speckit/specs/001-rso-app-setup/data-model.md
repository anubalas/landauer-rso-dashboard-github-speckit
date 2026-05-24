# Data Model: 001-rso-app-setup

**Phase 1 output** | **Branch**: `001-rso-app-setup` | **Date**: 2026-05-24
**Storage**: DynamoDB single-table (`LandauerRSO-<env>`)

---

## DynamoDB Key Schema

| Attribute | Type | Purpose |
|-----------|------|---------|
| `PK` | String (partition key) | Entity type + ID prefix |
| `SK` | String (sort key) | Sub-entity or metadata discriminator |
| `GSI1PK` / `GSI1SK` | String | Access pattern: period/date range queries |
| `GSI2PK` / `GSI2SK` | String | Access pattern: status + date queries |

**Global Secondary Indexes**:
- **GSI1**: `GSI1PK` + `GSI1SK` — dose records by worker + period; reports by type
- **GSI2**: `GSI2PK` + `GSI2SK` — reports by status + generatedAt; users by email

---

## Entities

### 1. Worker

Represents an occupationally exposed individual tracked by the RSO.

| Field | Type | Constraints |
|-------|------|------------|
| `PK` | `WORKER#<workerId>` | Partition key |
| `SK` | `PROFILE` | Sort key |
| `workerId` | string (UUID) | Required, immutable |
| `firstName` | string | Required, max 100 chars |
| `lastName` | string | Required, max 100 chars |
| `email` | string | Required, valid email, encrypted at rest via KMS |
| `department` | string | Required, max 200 chars |
| `occupationType` | `enum` | `RADIATION_WORKER` \| `DECLARED_PREGNANT` \| `MINOR` \| `GENERAL_EMPLOYEE` |
| `startDate` | string (ISO 8601) | Required |
| `endDate` | string (ISO 8601) \| null | Optional; set on separation |
| `active` | boolean | Required; soft-delete pattern |
| `createdAt` | string (ISO 8601) | System-set on creation |
| `updatedAt` | string (ISO 8601) | System-set on mutation |
| `GSI1PK` | `WORKER#ACTIVE` \| `WORKER#INACTIVE` | Status-based listing |
| `GSI1SK` | `<lastName>#<workerId>` | Alphabetic sort for listings |

**Access patterns**:
- Get by ID: `PK=WORKER#<id>`, `SK=PROFILE`
- List active workers: `GSI1PK=WORKER#ACTIVE` (sort by lastName)

---

### 2. DoseRecord

An individual dosimetry badge reading or instrument measurement for a worker.

| Field | Type | Constraints |
|-------|------|------------|
| `PK` | `WORKER#<workerId>` | Partition key (co-located with Worker) |
| `SK` | `DOSE#<period>#<recordId>` | Sort key; period = `YYYY-MM` |
| `recordId` | string (UUID) | Required, immutable |
| `workerId` | string | Required, FK to Worker |
| `period` | string (`YYYY-MM`) | Required; monitoring period |
| `doseValueMsv` | number | Required; in millisieverts (canonical unit per constitution) |
| `doseType` | `enum` | `WHOLE_BODY` \| `EXTREMITY` \| `LENS_OF_EYE` \| `SHALLOW` |
| `measurementSource` | string | Required; badge vendor, instrument model, or manual |
| `vendorBadgeId` | string \| null | Optional; external badge ID from vendor |
| `reportedAt` | string (ISO 8601) | When record was submitted to system |
| `submittedBy` | string (userId) | Cognito sub of submitting RSO |
| `status` | `enum` | `PENDING_REVIEW` \| `CONFIRMED` \| `DISPUTED` \| `CORRECTED` |
| `correctionOf` | string \| null | recordId of record being corrected (immutable linkage) |
| `notes` | string \| null | Optional; max 1000 chars |
| `createdAt` | string (ISO 8601) | System-set |
| `GSI1PK` | `WORKER#<workerId>` | Period-range queries |
| `GSI1SK` | `PERIOD#<period>` | Sort by period for annual accumulation |

**Validation rules**:
- `doseValueMsv` MUST be ≥ 0 and ≤ 10,000 (hard ceiling; values above trigger alert)
- `period` MUST be a valid `YYYY-MM` not in the future
- Corrections (`correctionOf`) are new records; original records are never mutated

**Access patterns**:
- List records for worker by period range: `PK=WORKER#<id>`, `SK begins_with DOSE#<period>`
- Annual accumulation: query `GSI1PK=WORKER#<id>`, `GSI1SK between PERIOD#YYYY-01 and PERIOD#YYYY-12`

---

### 3. AuditLog

Immutable append-only audit trail for all compliance-significant actions.

| Field | Type | Constraints |
|-------|------|------------|
| `PK` | `AUDIT#<entityType>#<entityId>` | Partition key |
| `SK` | `<timestamp>#<auditId>` | Sort key; ISO 8601 + UUID for uniqueness |
| `auditId` | string (UUID) | Required, immutable |
| `entityType` | string | `WORKER` \| `DOSE_RECORD` \| `REPORT` \| `USER` |
| `entityId` | string | ID of affected entity |
| `action` | string | `CREATE` \| `UPDATE` \| `DELETE` \| `EXPORT` \| `LOGIN` \| `ROLE_CHANGE` |
| `actorId` | string | Cognito sub of acting user |
| `actorRole` | string | Role at time of action (`RSO` \| `REVIEWER` \| `AUDITOR`) |
| `actorEmail` | string | Stored at time of action (PII; encrypted) |
| `timestamp` | string (ISO 8601) | System-set; microsecond precision |
| `ipAddress` | string \| null | Optional; source IP for security audit |
| `changes` | object | Before/after diff for UPDATE actions; null for others |
| `requestId` | string | Lambda request ID for log correlation |
| `ttl` | number \| null | DynamoDB TTL epoch; null = permanent (compliance minimum) |

**Constraints**:
- MUST be written in same Lambda invocation as the mutation it records (synchronous).
- `ttl` MUST only be set if the retention minimum is satisfied per 10 CFR 20.2106.
- No application code path may delete AuditLog items (IAM policy enforced at table level).

**Access patterns**:
- Get audit trail for entity: `PK=AUDIT#WORKER#<id>`, sort by SK ascending
- Get all audit entries for time range: requires full scan or separate GSI (future)

---

### 4. RegulatoryReport

A generated compliance report submitted to NRC or state agency.

| Field | Type | Constraints |
|-------|------|------------|
| `PK` | `REPORT#<reportId>` | Partition key |
| `SK` | `METADATA` | Sort key |
| `reportId` | string (UUID) | Required, immutable |
| `reportType` | `enum` | `NRC_ANNUAL` \| `STATE_ANNUAL` \| `INCIDENT` \| `TERMINATION` |
| `periodStart` | string (ISO 8601 date) | Required |
| `periodEnd` | string (ISO 8601 date) | Required |
| `generatedBy` | string (userId) | Required |
| `generatedAt` | string (ISO 8601) | System-set at generation time |
| `sha256Checksum` | string | SHA-256 of report content; required per constitution III |
| `s3Key` | string | S3 object key of stored report file |
| `status` | `enum` | `DRAFT` \| `FINALIZED` \| `SUBMITTED` \| `SUPERSEDED` |
| `submittedAt` | string \| null | Date/time of regulatory submission |
| `submittedTo` | string \| null | Agency identifier |
| `workerCount` | number | Count of workers included |
| `totalDoseMsv` | number | Aggregate dose in report (mSv) |
| `createdAt` | string (ISO 8601) | System-set |
| `GSI2PK` | `REPORT#<reportType>` | Report type listing |
| `GSI2SK` | `<status>#<generatedAt>` | Status + date sort |

**Access patterns**:
- Get report by ID: `PK=REPORT#<id>`, `SK=METADATA`
- List reports by type and status: `GSI2PK=REPORT#NRC_ANNUAL`, filter by status

---

### 5. UserProfile

Cognito is authoritative for auth; DynamoDB stores application-layer profile and role.

| Field | Type | Constraints |
|-------|------|------------|
| `PK` | `USER#<cognitoSub>` | Partition key |
| `SK` | `PROFILE` | Sort key |
| `userId` | string | Cognito sub (immutable) |
| `email` | string | Encrypted at rest; synced from Cognito on login |
| `role` | `enum` | `RSO` \| `REVIEWER` \| `AUDITOR` |
| `firstName` | string | |
| `lastName` | string | |
| `lastLoginAt` | string (ISO 8601) \| null | Updated on each login event |
| `active` | boolean | RSO can deactivate users |
| `createdAt` | string (ISO 8601) | |
| `GSI2PK` | `USER#EMAIL` | Email lookup |
| `GSI2SK` | `<email>` | |

---

## RBAC Permission Matrix

| Resource | RSO | Reviewer | Auditor |
|----------|:---:|:--------:|:-------:|
| Workers — read | ✅ | ✅ | ✅ |
| Workers — write | ✅ | ❌ | ❌ |
| Dose Records — read | ✅ | ✅ | ✅ |
| Dose Records — submit | ✅ | ❌ | ❌ |
| Dose Records — correct | ✅ | ❌ | ❌ |
| Reports — generate | ✅ | ❌ | ❌ |
| Reports — read/export | ✅ | ✅ | ✅ |
| Audit Log — read | ✅ | ❌ | ✅ |
| Users — manage roles | ✅ | ❌ | ❌ |

---

## Regulatory Constants (domain/regulatory-limits.ts)

```typescript
// 10 CFR 20.1201 — Occupational dose limits
export const ANNUAL_WHOLE_BODY_LIMIT_MSV = 50;        // 5 rem
export const ANNUAL_EXTREMITY_LIMIT_MSV = 500;         // 50 rem
export const ANNUAL_LENS_OF_EYE_LIMIT_MSV = 150;       // 15 rem
export const ANNUAL_SHALLOW_LIMIT_MSV = 500;           // 50 rem
export const ANNUAL_DECLARED_PREGNANT_LIMIT_MSV = 5;   // 500 mrem (10 CFR 20.1208)
export const ANNUAL_MINOR_LIMIT_MSV = 1;               // 100 mrem (10 CFR 20.1207)
```
