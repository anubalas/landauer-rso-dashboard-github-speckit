# API Contract: Landauer RSO Backend

**Branch**: `001-rso-app-setup` | **Date**: 2026-05-24
**Gateway**: AWS API Gateway HTTP API (v2)
**Base URL**: `https://<api-id>.execute-api.<region>.amazonaws.com/<stage>`
**Auth**: Cognito JWT Bearer token (except `/health`)

---

## Global Conventions

### Request Headers

```
Authorization: Bearer <cognito-id-token>
Content-Type: application/json
```

### Response Envelope

**Success**:
```json
{
  "data": { ... },
  "meta": {
    "requestId": "string",
    "timestamp": "ISO-8601"
  }
}
```

**Error**:
```json
{
  "error": {
    "code": "ERROR_CODE",
    "message": "Human-readable description",
    "details": { }
  },
  "meta": {
    "requestId": "string",
    "timestamp": "ISO-8601"
  }
}
```

### Error Codes

| HTTP Status | Code | Meaning |
|-------------|------|---------|
| 400 | `VALIDATION_ERROR` | Request body/params failed validation |
| 401 | `UNAUTHORIZED` | Missing or invalid JWT |
| 403 | `FORBIDDEN` | Valid JWT but insufficient role |
| 404 | `NOT_FOUND` | Resource does not exist |
| 409 | `CONFLICT` | Duplicate or state conflict |
| 422 | `DOSE_LIMIT_EXCEEDED` | Submitted dose would exceed regulatory limit |
| 500 | `INTERNAL_ERROR` | Unhandled server error |

---

## Endpoints

### Health

#### `GET /health`

Public endpoint; no auth required.

**Response 200**:
```json
{
  "status": "ok",
  "environment": "dev"
}
```

---

### Workers

#### `GET /workers`

List all workers. Roles: RSO, Reviewer, Auditor.

**Query Parameters**:

| Param | Type | Default | Description |
|-------|------|---------|-------------|
| `active` | boolean | `true` | Filter by active status |
| `limit` | number | `50` | Max results (1–200) |
| `nextToken` | string | — | Pagination cursor |

**Response 200**:
```json
{
  "data": {
    "workers": [
      {
        "workerId": "uuid",
        "firstName": "string",
        "lastName": "string",
        "department": "string",
        "occupationType": "RADIATION_WORKER",
        "startDate": "YYYY-MM-DD",
        "active": true,
        "createdAt": "ISO-8601"
      }
    ],
    "nextToken": "string | null"
  }
}
```

---

#### `POST /workers`

Create a new worker. Role: RSO only.

**Request Body**:
```json
{
  "firstName": "string",
  "lastName": "string",
  "email": "string",
  "department": "string",
  "occupationType": "RADIATION_WORKER | DECLARED_PREGNANT | MINOR | GENERAL_EMPLOYEE",
  "startDate": "YYYY-MM-DD"
}
```

**Validation**:
- All fields required
- `email` must be valid format
- `startDate` must not be in the future
- `occupationType` must be one of the enum values

**Response 201**:
```json
{
  "data": {
    "workerId": "uuid",
    "firstName": "string",
    "lastName": "string",
    "email": "string",
    "department": "string",
    "occupationType": "RADIATION_WORKER",
    "startDate": "YYYY-MM-DD",
    "active": true,
    "createdAt": "ISO-8601"
  }
}
```

**Side effects**: Audit log entry `CREATE` on `WORKER` written synchronously.

---

#### `GET /workers/{workerId}`

Get worker profile. Roles: RSO, Reviewer, Auditor.

**Response 200**: Full worker object (same as POST response body).
**Response 404**: Worker not found.

---

#### `PUT /workers/{workerId}`

Update worker profile. Role: RSO only.

**Request Body** (all fields optional; only provided fields updated):
```json
{
  "firstName": "string",
  "lastName": "string",
  "department": "string",
  "occupationType": "string",
  "endDate": "YYYY-MM-DD",
  "active": false
}
```

**Response 200**: Updated worker object.
**Side effects**: Audit log entry `UPDATE` with before/after diff written synchronously.

---

### Dose Records

#### `GET /workers/{workerId}/doses`

List dose records for a worker. Roles: RSO, Reviewer, Auditor.

**Query Parameters**:

| Param | Type | Description |
|-------|------|-------------|
| `periodStart` | `YYYY-MM` | Start of period range (inclusive) |
| `periodEnd` | `YYYY-MM` | End of period range (inclusive) |
| `doseType` | string | Filter by dose type |
| `limit` | number | Max results (default 50) |
| `nextToken` | string | Pagination cursor |

**Response 200**:
```json
{
  "data": {
    "doses": [
      {
        "recordId": "uuid",
        "workerId": "uuid",
        "period": "YYYY-MM",
        "doseValueMsv": 0.5,
        "doseType": "WHOLE_BODY",
        "measurementSource": "Landauer Badge",
        "status": "CONFIRMED",
        "reportedAt": "ISO-8601",
        "submittedBy": "userId",
        "correctionOf": null,
        "notes": null
      }
    ],
    "annualAccumulationMsv": 3.2,
    "annualLimitMsv": 50,
    "nextToken": "string | null"
  }
}
```

**Note**: `annualAccumulationMsv` is included when `periodStart`/`periodEnd` span a calendar year.

---

#### `POST /workers/{workerId}/doses`

Submit a new dose record. Role: RSO only.

**Request Body**:
```json
{
  "period": "YYYY-MM",
  "doseValueMsv": 0.5,
  "doseType": "WHOLE_BODY | EXTREMITY | LENS_OF_EYE | SHALLOW",
  "measurementSource": "string",
  "vendorBadgeId": "string | null",
  "notes": "string | null"
}
```

**Validation**:
- `doseValueMsv` ≥ 0 and ≤ 10,000
- `period` must be valid `YYYY-MM` not in the future
- System checks if submission would cause annual limit breach → returns `422 DOSE_LIMIT_EXCEEDED`
  with `{ projectedAnnualMsv, limitMsv }` in error details (does not block; warning emitted as
  CloudWatch metric; RSO must acknowledge with `?acknowledgeLimit=true`)

**Response 201**: Created dose record object.
**Side effects**: Audit log entry `CREATE` on `DOSE_RECORD` written synchronously.

---

#### `POST /workers/{workerId}/doses/{recordId}/corrections`

Submit a correction for a dose record. Role: RSO only.
Creates a new record linked via `correctionOf`; original is set to `status=CORRECTED`.

**Request Body**: Same as `POST /workers/{workerId}/doses` plus:
```json
{
  "correctionReason": "string"
}
```

**Response 201**: New correction record.
**Side effects**: Audit entries on both original and correction records written synchronously.

---

### Reports

#### `POST /reports`

Generate a regulatory report. Role: RSO only.

**Request Body**:
```json
{
  "reportType": "NRC_ANNUAL | STATE_ANNUAL | INCIDENT | TERMINATION",
  "periodStart": "YYYY-MM-DD",
  "periodEnd": "YYYY-MM-DD",
  "workerIds": ["uuid"] 
}
```

Note: `workerIds` is optional; omit to include all active workers in period.

**Response 202** (async generation):
```json
{
  "data": {
    "reportId": "uuid",
    "status": "DRAFT",
    "estimatedCompletionSeconds": 30
  }
}
```

**Side effects**: Audit log `CREATE` on `REPORT`; report file stored in S3 with SHA-256 checksum.

---

#### `GET /reports/{reportId}`

Get report metadata and download URL. Roles: RSO, Reviewer, Auditor.

**Response 200**:
```json
{
  "data": {
    "reportId": "uuid",
    "reportType": "NRC_ANNUAL",
    "periodStart": "YYYY-MM-DD",
    "periodEnd": "YYYY-MM-DD",
    "status": "FINALIZED",
    "generatedAt": "ISO-8601",
    "sha256Checksum": "hex-string",
    "workerCount": 12,
    "totalDoseMsv": 45.6,
    "downloadUrl": "presigned-s3-url (30 min TTL)"
  }
}
```

---

#### `GET /reports`

List reports. Roles: RSO, Reviewer, Auditor.

**Query Parameters**: `reportType`, `status`, `limit`, `nextToken`.

**Response 200**: Array of report summary objects.

---

### Audit Log

#### `GET /audit/{entityType}/{entityId}`

Get full audit trail for an entity. Roles: RSO, Auditor.

**Path Parameters**: `entityType` = `WORKER | DOSE_RECORD | REPORT | USER`

**Response 200**:
```json
{
  "data": {
    "auditEntries": [
      {
        "auditId": "uuid",
        "action": "CREATE",
        "actorId": "userId",
        "actorRole": "RSO",
        "timestamp": "ISO-8601",
        "changes": null,
        "requestId": "lambda-request-id"
      }
    ]
  }
}
```

---

#### `GET /audit`

Query audit log with filters. Roles: RSO, Auditor.

**Query Parameters**: `entityType`, `actorId`, `action`, `from` (ISO date), `to` (ISO date), `limit`, `nextToken`.

---

### Users

#### `GET /users/me`

Get current authenticated user's profile. All roles.

**Response 200**: UserProfile object.

---

#### `GET /users`

List users. Role: RSO only.

**Response 200**: Array of UserProfile objects (email masked for Auditor/Reviewer).

---

#### `PUT /users/{userId}/role`

Change a user's role. Role: RSO only. Requires second-approver acknowledgement header.

**Request Headers**: `X-Approver-Token: <approver-jwt>` (second RSO must be different user)

**Request Body**:
```json
{
  "role": "RSO | REVIEWER | AUDITOR"
}
```

**Response 200**: Updated UserProfile.
**Side effects**: Audit log `ROLE_CHANGE` written synchronously.
