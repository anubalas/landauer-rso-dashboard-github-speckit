# Implementation Plan: RSO App Fullstack Setup

**Branch**: `001-rso-app-setup` | **Date**: 2026-05-24 | **Spec**: `specs/001-rso-app-setup/spec.md`
**Input**: User description: "Use React + Vite + TypeScript + Tailwind CSS. AWS Cognito for auth, Lambda + API Gateway for backend, DynamoDB for data. Deploy with SAM."

## Summary

Establish the full-stack scaffold for the Landauer RSO (Radiation Safety Officer) web application.
The frontend is a React 18 + Vite 5 + TypeScript 5 + Tailwind CSS 3 SPA. The backend is a set of
AWS Lambda functions (Node.js 20) exposed via API Gateway HTTP API, secured by AWS Cognito JWT
authorization, with DynamoDB single-table storage. Infrastructure is deployed via AWS SAM.
The scaffold includes all domain compliance modules, RBAC middleware, audit trail infrastructure,
and observability wiring per the project constitution.

## Technical Context

**Language/Version**: TypeScript 5.x (strict mode) — frontend (Node 20 / browser) + backend (Node 20 Lambda runtime)
**Primary Dependencies**:
- Frontend: React 18, Vite 5, Tailwind CSS 3, TanStack Query v5, Zustand, React Router v6, `@aws-amplify/auth`
- Backend: AWS Lambda Powertools (logger, tracer, metrics), `aws-jwt-verify`, `@aws-sdk/client-dynamodb` v3
**Storage**: DynamoDB single-table (`LandauerRSO-<env>`), KMS CMK encryption, PITR enabled
**Testing**: Vitest + React Testing Library (frontend) / Jest + ts-jest + aws-sdk-client-mock (backend)
**Target Platform**: Web SPA (S3 + CloudFront) + AWS serverless backend (Lambda + API Gateway HTTP API)
**Project Type**: Full-stack web application (regulated compliance domain)
**Performance Goals**: API p99 latency < 2 s (per constitution Principle V); dashboard FCP < 3 s
**Constraints**: TLS 1.2+, AES-256/KMS at rest, PII excluded from logs, audit writes synchronous
**Scale/Scope**: 10–100 RSO users; thousands of dosimetry records per year; multi-environment (dev/staging/prod)

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| Principle | Status | Notes |
|-----------|--------|-------|
| I. Type-Safe React Architecture | ✅ PASS | TypeScript strict mode; function components; TanStack Query; Zustand |
| II. AWS Serverless-First | ⚠️ DEVIATION | SAM instead of CDK — see Complexity Tracking for justification |
| III. Radiation Safety Compliance | ✅ PASS | RBAC (3 roles via Cognito Groups); second-approver for privilege escalation (T038); audit trail synchronous; KMS encryption; dose limit constants; retention-enforcer (T030–T031) |
| IV. Test-Driven Quality | ✅ PASS | Vitest + Jest; 100% domain coverage enforced; RTL mandatory; TDD on compliance modules |
| V. Observability & Auditability | ✅ PASS | Lambda Powertools logger/tracer/metrics; X-Ray; CloudWatch alarms planned |

**Post-Phase 1 re-check**: All gates still PASS. SAM deviation is tracked and justified below.

## Project Structure

### Documentation (this feature)

```text
specs/001-rso-app-setup/
├── plan.md              # This file
├── research.md          # Phase 0 output (all NEEDS CLARIFICATION resolved)
├── data-model.md        # Phase 1 output (DynamoDB single-table + entities)
├── quickstart.md        # Phase 1 output (setup, local dev, deploy)
├── contracts/
│   └── api-contract.md  # Phase 1 output (full REST API contract)
└── tasks.md             # Phase 2 output (/speckit-tasks command)
```

### Source Code (repository root)

```text
frontend/
├── src/
│   ├── components/          # Shared, reusable UI components
│   │   ├── layout/          # AppShell, Sidebar, Header
│   │   ├── workers/         # Worker list, profile, form
│   │   ├── doses/           # Dose record table, submission form
│   │   ├── reports/         # Report list, detail, generate modal
│   │   └── ui/              # Buttons, inputs, badges, alerts (Tailwind primitives)
│   ├── pages/               # Route-level components
│   │   ├── DashboardPage.tsx
│   │   ├── WorkersPage.tsx
│   │   ├── WorkerDetailPage.tsx
│   │   ├── DosesPage.tsx
│   │   ├── ReportsPage.tsx
│   │   ├── AuditPage.tsx
│   │   └── LoginPage.tsx
│   ├── hooks/               # Custom hooks (useWorkers, useDoses, useAuth, etc.)
│   ├── services/            # API client functions (wrappers for fetch + TanStack Query)
│   │   └── api-client.ts
│   ├── domain/              # Pure TS — compliance-critical, 100% test coverage required
│   │   ├── regulatory-limits.ts
│   │   ├── units.ts
│   │   └── dose-display.ts  # Formatting helpers for server-provided accumulation values
│   │   # NOTE: dose-accumulator and alara-checker are server-side only (backend/src/domain/).
│   │   # The frontend renders accumulation data returned by the API; no client-side math.
│   ├── types/               # Shared TypeScript interfaces (Worker, DoseRecord, etc.)
│   └── router.tsx           # React Router v6 data router config
├── tests/
│   ├── unit/
│   └── integration/
├── index.html
├── vite.config.ts
├── tailwind.config.ts
└── tsconfig.json

backend/
├── src/
│   ├── handlers/            # Lambda entry points (thin; delegate to services)
│   │   ├── workers.ts
│   │   ├── doses.ts
│   │   ├── reports.ts
│   │   ├── audit.ts
│   │   ├── users.ts
│   │   └── health.ts
│   ├── services/            # Business logic
│   │   ├── worker-service.ts
│   │   ├── dose-service.ts
│   │   ├── report-service.ts
│   │   └── user-service.ts
│   ├── domain/              # Compliance calculations — 100% unit test coverage required
│   │   ├── regulatory-limits.ts
│   │   ├── units.ts
│   │   ├── dose-accumulator.ts
│   │   └── alara-checker.ts
│   ├── models/              # DynamoDB item types + key builders + mappers
│   │   ├── worker.ts
│   │   ├── dose-record.ts
│   │   ├── audit-log.ts
│   │   ├── report.ts
│   │   └── user-profile.ts
│   ├── middleware/          # Handler middleware (compose pattern)
│   │   ├── auth.ts          # JWT extraction + Cognito group → role mapping
│   │   ├── rbac.ts          # Role check per route
│   │   ├── logger.ts        # Powertools logger setup
│   │   └── error-handler.ts # Standard error envelope
│   └── audit/
│       └── audit-writer.ts  # Synchronous audit log entry writer
├── tests/
│   ├── unit/
│   └── integration/
├── template.yaml            # SAM template
├── samconfig.toml           # SAM deployment configuration
├── jest.config.ts
└── tsconfig.json

.github/
└── workflows/
    └── ci.yml               # GitHub Actions CI pipeline
```

**Structure Decision**: Option 2 (Web application). Frontend and backend are co-located in the
same repository as separate top-level directories. SAM template lives in `backend/` and manages
all Lambda + API Gateway + Cognito + DynamoDB resources. Frontend is built separately and
deployed to S3/CloudFront (also declared in `backend/template.yaml` as SAM resources).

## Complexity Tracking

| Violation | Why Needed | Simpler Alternative Rejected Because |
|-----------|------------|--------------------------------------|
| SAM instead of AWS CDK (Constitution II) | SAM provides `sam local invoke` and `sam local start-api` for true Lambda integration testing without AWS deployment; critical for TDD compliance (Principle IV) in a local dev environment. SAM is also IaC (CloudFormation) and satisfies the spirit of "no manual console changes." | CDK does not offer equivalent local Lambda execution without third-party tools (e.g., `cdk-local` + localstack), adding toolchain complexity. SAM output is CloudFormation, identical to CDK output; migration path to CDK is low-risk if the project grows beyond Lambda-only infrastructure. Tracked for future constitutional amendment consideration. |
