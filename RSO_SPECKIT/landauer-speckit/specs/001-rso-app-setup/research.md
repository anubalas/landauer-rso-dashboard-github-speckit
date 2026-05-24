# Research: 001-rso-app-setup

**Phase 0 output for plan.md** | **Branch**: `001-rso-app-setup` | **Date**: 2026-05-24

---

## 1. Frontend Stack

### Decision: React 18 + Vite 5 + TypeScript 5 + Tailwind CSS 3

**Rationale**:
- Vite 5 provides sub-second HMR and native ESM builds; significantly faster than CRA or webpack
  for a TypeScript project of this scale.
- React 18 concurrent features (Suspense, transitions) improve perceived performance for
  dose-data dashboards with async data loading.
- TypeScript 5 strict mode enforces the NON-NEGOTIABLE type-safety principle from the constitution.
- Tailwind CSS 3 JIT compiler generates minimal CSS; no runtime style injection means no CSP
  complications in a regulated web app.

**Alternatives considered**:
- Next.js — rejected; server-side rendering adds operational complexity without clear benefit
  for an authenticated internal tool. Static SPA served via S3/CloudFront is simpler.
- Create React App — rejected; deprecated upstream, no Vite parity on build speed.

**Key config decisions**:
- `tsconfig.json`: `"strict": true`, `"noImplicitAny": true`, `"exactOptionalPropertyTypes": true`
- Vite alias: `@/` → `src/` for clean imports
- Tailwind: custom design tokens for radiation-safety UI (alert colors, status indicators)

---

## 2. State Management

### Decision: TanStack Query v5 (server state) + Zustand (client state)

**Rationale**:
- TanStack Query v5 handles all API data fetching, caching, background refresh, and error states
  with minimal boilerplate; aligns with constitution Principle I.
- Zustand is minimal, TypeScript-native, and sufficient for client-only state (UI toggles,
  selected filters, modal state). Redux is explicitly prohibited by the constitution.

**Alternatives considered**:
- SWR — rejected; TanStack Query has richer mutation lifecycle hooks needed for compliance
  write operations (optimistic updates with rollback on audit-trail failure).
- React Context for server state — rejected; causes excessive re-renders at dashboard scale.

---

## 3. Authentication

### Decision: AWS Cognito User Pools + Hosted UI + Cognito Groups for RBAC

**Rationale**:
- Cognito User Pools provides managed auth with MFA, password policies, and JWT issuance;
  no custom auth server to maintain.
- Cognito Groups (`RSO`, `Reviewer`, `Auditor`) map directly to the three RBAC roles required
  by constitution Principle III. Group membership is embedded in the ID token claims.
- Hosted UI accelerates initial delivery; a custom auth UI can be layered later if branding
  requires it.
- `amazon-cognito-identity-js` / `aws-amplify/auth` used only for token management in the
  frontend; the heavy Amplify library is excluded.

**JWT validation in Lambda**:
- Use `aws-jwt-verify` (AWS-maintained) for Cognito JWT validation in Lambda middleware;
  no external JWKS calls needed in hot paths (keys cached in Lambda runtime memory).

**Alternatives considered**:
- Auth0 / Okta — rejected; Cognito is native AWS, avoids third-party dependency in a regulated
  system, and integrates directly with API Gateway authorizers.
- API Gateway Cognito Authorizer — preferred over Lambda authorizer for standard JWT validation
  (lower latency, no cold-start cost on auth check).

---

## 4. Backend Compute & API

### Decision: AWS Lambda (Node.js 20.x) + API Gateway HTTP API

**Rationale**:
- Node.js 20.x is the current LTS runtime; TypeScript compiled to CommonJS or ESM both work.
- HTTP API (v2) is 70% cheaper than REST API (v1) and supports Cognito JWT authorizers natively
  with lower latency. Sufficient for this use case (no API keys, usage plans, or WAF needed at v1).
- Lambda functions will be authored in TypeScript and compiled via `esbuild` (via SAM build).

**Lambda handler pattern**:
- Thin handler file (`handler.ts`) delegates to a service layer; no business logic in handlers.
- Shared middleware stack: JWT auth extraction → RBAC check → structured logging → error boundary.
- `@aws-lambda-powertools/logger`, `@aws-lambda-powertools/tracer`, `@aws-lambda-powertools/metrics`
  satisfy constitution Principle V (structured JSON logs, X-Ray tracing, custom metrics).

**Alternatives considered**:
- Express on Lambda (lambda-web-adapter) — rejected; adds unnecessary abstraction layer and
  cold-start overhead.
- AppSync GraphQL — rejected; REST is simpler to audit and test for regulatory purposes.

---

## 5. Data Storage

### Decision: DynamoDB single-table design

**Rationale**:
- Single-table design collocates related entities (Worker + DoseRecords + AuditLogs) to minimize
  read operations; suitable for the access patterns of this application.
- All tables use KMS customer-managed keys (CMKs) per constitution Principle III (AES-256 at rest).
- Point-In-Time Recovery (PITR) enabled on all tables for data retention compliance.
- DynamoDB Streams on the AuditLog table enables future event-driven integrations (e.g.,
  regulatory notification pipelines) without schema changes.

**Access patterns**:
1. Get worker profile by ID
2. List dose records for worker by period (GSI: workerId + period)
3. List all audit entries for an entity (by entityType + entityId)
4. List reports by status and date range (GSI: status + generatedAt)
5. Get user profile by Cognito sub

**Alternatives considered**:
- PostgreSQL (RDS) — rejected; requires persistent VPC infrastructure, conflicts with Principle II
  without explicit justification, and adds cold-start latency for Lambda connections.
- DynamoDB multi-table — rejected; single-table simplifies IAM policy scope and deployment.

---

## 6. Deployment: SAM vs CDK

### Decision: AWS SAM (Serverless Application Model) — CONSTITUTIONAL DEVIATION

**Deviation from constitution Principle II**: Constitution mandates AWS CDK (TypeScript); this
feature uses SAM instead.

**Justification** (tracked in Complexity Tracking):
- SAM is IaC (CloudFormation-based) and satisfies the spirit of "no manual console changes."
- SAM provides `sam local invoke` and `sam local start-api` for Lambda integration testing
  without full AWS deployment; critical for TDD compliance (Principle IV).
- SAM `template.yaml` is simpler to read and review for compliance audits than equivalent CDK.
- SAM output is CloudFormation, identical to CDK output; migration path to CDK is low-risk.
- This deviation is scoped to the initial project scaffold. A CDK migration can be proposed
  via constitution amendment if the project grows beyond Lambda-only infrastructure.

---

## 7. Testing Stack

### Decision: Vitest + React Testing Library (frontend) / Jest + aws-sdk-client-mock (backend)

**Rationale**:
- Vitest 1.x is native to Vite; no separate Babel/Jest config needed for frontend.
- React Testing Library (RTL) is mandated by constitution Principle IV; Enzyme is prohibited.
- Jest with `ts-jest` is the standard for Lambda unit tests; compatible with powertools mocking.
- `aws-sdk-client-mock` enables DynamoDB and Cognito client mocking in Lambda unit tests
  without actual AWS calls.
- `@aws-sdk/client-dynamodb` v3 modular client reduces Lambda bundle size vs v2.

**Coverage tooling**:
- `vitest --coverage` with `@vitest/coverage-v8` for frontend
- `jest --coverage` for backend; both integrated in CI gates

---

## 8. Frontend Routing

### Decision: React Router v6 (Data Router mode)

**Rationale**:
- Data Router mode allows route-level data loading with Suspense; aligns with TanStack Query
  integration patterns.
- Protected route wrapper enforces Cognito authentication before any route renders.

---

## 9. CI/CD

### Decision: GitHub Actions

**Pipeline stages** (aligns with constitution CI Quality Gates):
1. `tsc --noEmit` (frontend + backend)
2. ESLint (`@typescript-eslint/recommended` + `react-hooks/exhaustive-deps`)
3. Vitest (frontend unit tests, coverage gate)
4. Jest (backend unit tests, coverage gate)
5. `sam validate` (SAM template validation)
6. `sam build` (esbuild compile)
7. Integration tests (against localstack or SAM local)

---

## Summary: All NEEDS CLARIFICATION Resolved

| Item | Resolution |
|------|-----------|
| Node.js Lambda version | 20.x (current LTS) |
| API Gateway type | HTTP API v2 (Cognito JWT authorizer) |
| DynamoDB design | Single-table |
| Auth library (frontend) | `@aws-amplify/auth` (token management only) |
| JWT validation (Lambda) | `aws-jwt-verify` |
| Lambda observability | AWS Lambda Powertools (logger, tracer, metrics) |
| Frontend test runner | Vitest + React Testing Library |
| Backend test runner | Jest + ts-jest + aws-sdk-client-mock |
| SAM vs CDK | SAM (justified deviation; see §6) |
| CI/CD | GitHub Actions |
