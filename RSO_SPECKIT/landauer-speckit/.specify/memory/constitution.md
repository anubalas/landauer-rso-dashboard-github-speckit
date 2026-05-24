<!--
SYNC IMPACT REPORT
==================
Version change: 0.0.0 → 1.0.0 (MAJOR: initial ratification from blank template)

Modified principles: none (initial population)

Added sections:
  - I.  Type-Safe React Architecture (NON-NEGOTIABLE)
  - II. AWS Serverless-First
  - III. Radiation Safety Compliance (NON-NEGOTIABLE)
  - IV. Test-Driven Quality (NON-NEGOTIABLE)
  - V.  Observability & Auditability
  - Domain & Compliance Standards (new)
  - Development Workflow & Quality Gates (new)
  - Governance (new)

Removed sections: none

Template updates:
  - .specify/templates/plan-template.md  ✅ aligned — Constitution Check gate references
    dynamically read this file; no structural changes required.
  - .specify/templates/spec-template.md  ✅ aligned — no new mandatory sections required
    by this constitution; FR tagging conventions unchanged.
  - .specify/templates/tasks-template.md ✅ aligned — standard phase structure covers
    compliance-critical and observability task types already present.
  - .specify/templates/checklist-template.md ✅ aligned — checklist items are
    feature-generated; no structural updates required.

Deferred TODOs: none — all fields resolved from project context and user input.
-->

# Landauer RSO Speckit Constitution

## Core Principles

### I. Type-Safe React Architecture (NON-NEGOTIABLE)

All UI code MUST be written in React with strict TypeScript (`"strict": true` in tsconfig);
`any` types are prohibited in production code — use `unknown` with type guards instead.
Components MUST be function components using hooks; class components are prohibited.
Props interfaces MUST be explicitly declared and co-located with their component file.
State management MUST use React Query (TanStack Query) for all server state and React Context
or Zustand for client-only state; Redux is prohibited without an approved architectural exception.
All public component APIs MUST include a JSDoc comment describing props and intended usage.
Custom hooks MUST be extracted whenever stateful logic is reused across two or more components.

**Rationale**: Radiation safety data surfaces in dashboards used by RSOs and regulators.
Type safety prevents silent data misrepresentation that could mask dose-limit violations or
produce incorrect regulatory reports.

### II. AWS Serverless-First

All backend compute MUST run as AWS Lambda functions (Node.js/TypeScript runtime); persistent
servers (EC2, ECS long-running tasks) are prohibited without a documented architectural exception
approved via amendment.
Infrastructure MUST be defined as code using AWS CDK (TypeScript); manual console changes to
production resources are prohibited and constitute a compliance violation.
APIs MUST be exposed via Amazon API Gateway (REST or HTTP API) with IAM or Amazon Cognito
authorization; unauthenticated endpoints are prohibited except for public health-check routes.
Operational data MUST be stored in Amazon DynamoDB; document/file storage MUST use Amazon S3
with server-side encryption enabled; relational databases require explicit architectural justification.
Lambda functions MUST be single-responsibility, stateless, and complete within a 15-minute limit.
Inter-service communication MUST use event-driven patterns (EventBridge, SQS, SNS) wherever
decoupling improves resilience or auditability.

**Rationale**: Serverless eliminates infrastructure management overhead, scales elastically with
radiation monitoring workloads, and aligns with cost-per-use billing appropriate for a
regulated safety system.

### III. Radiation Safety Compliance (NON-NEGOTIABLE)

All dosimetry and dose-record mutations MUST produce an immutable audit trail entry written
within the same Lambda invocation; audit records MUST NOT be deletable via application code.
The system MUST enforce role-based access control (RBAC) with at minimum three roles:
**RSO** (full read/write/admin), **Reviewer** (read + export), and **Auditor** (read-only with
immutable export). Privilege escalation MUST require a second approver.
All regulatory reports (NRC, state agency) MUST include a SHA-256 checksum and generation
timestamp embedded in the document; any post-generation modification MUST be detectable.
Personal dosimetry data (PII, dose history) MUST be encrypted at rest (AES-256 via AWS KMS)
and in transit (TLS 1.2+); PII MUST NOT appear in application logs.
Compliance-critical calculations (dose accumulation, ALARA analysis, limit comparisons) MUST
reside in isolated, pure TypeScript modules with 100% unit test coverage; business logic in
React components for these calculations is prohibited.
Regulatory dose limits (e.g., 50 mSv/year whole body per 10 CFR 20.1201) MUST be encoded as
named, versioned constants — never as inline magic numbers.

**Rationale**: Radiation safety is a life-safety domain governed by NRC 10 CFR Part 20 and
equivalent state regulations. Data integrity failures carry regulatory enforcement, liability,
and public health consequences.

### IV. Test-Driven Quality (NON-NEGOTIABLE)

Tests MUST be written before implementation for all compliance-critical code paths (TDD);
the Red-Green-Refactor cycle is mandatory for dose calculation and RBAC modules.
The test pyramid MUST be maintained: unit tests > integration tests > end-to-end tests by count.
Compliance-critical modules MUST maintain 100% unit test coverage; overall project coverage
floor is 80% (enforced in CI).
Integration tests MUST cover all Lambda handler entry points and all API Gateway routes.
React components MUST be tested with React Testing Library; Enzyme is prohibited.
No PR may be merged if any test is failing or skipped without a documented, time-bounded
exception approved by the tech lead.

**Rationale**: Defects in dose calculations or access control carry regulatory and safety risk.
The testing discipline is the primary pre-production defect gate in this domain.

### V. Observability & Auditability

Every Lambda function MUST emit structured JSON logs to CloudWatch using the shared logger
utility; raw `console.log` calls are prohibited in production code.
Distributed traces MUST be enabled via AWS X-Ray on all Lambda functions and API Gateway stages.
Business-level events (dose record submission, report generation, login, role change) MUST be
emitted as custom CloudWatch metrics with a namespace of `LandauerRSO/<environment>`.
CloudWatch Alarms MUST be configured for: error rate > 1%, latency p99 > 2 s, and any failed
compliance-write operation (zero tolerance).
All user-initiated mutations on dosimetry data MUST produce an audit log entry within the same
Lambda invocation (synchronous, not async) to guarantee causal ordering.

**Rationale**: Regulators may request full system activity logs during inspections. Observability
also enables fast incident response in a safety-critical system and provides evidence of
continuous compliance.

## Domain & Compliance Standards

This project operates in the ionizing radiation safety domain under applicable federal and
state regulations. The following domain constraints MUST be respected across all features:

- **Dose Units**: All internal calculations MUST use a single canonical unit per module
  (millisieverts or millirem); mixed units within a single function are prohibited.
  Unit conversion utilities MUST be centralized in `src/domain/units.ts`.
- **Regulatory Limits**: Annual occupational dose limits and derived air concentrations MUST be
  encoded as named constants in `src/domain/regulatory-limits.ts`, tagged with the applicable
  CFR citation, and versioned when regulations change.
- **Data Retention**: Dosimetry records MUST be retained per the regulatory minimum (typically
  3 years post-employment or until the worker reaches age 75, whichever is later, per
  10 CFR 20.2106); deletion workflows MUST enforce these limits and require RSO approval.
- **ALARA**: Features involving dose optimization MUST document, in spec.md, how the ALARA
  (As Low As Reasonably Achievable) principle is supported or acknowledged.
- **Vendor Data Ingestion**: Data arriving from dosimetry vendors (badge readers, instrument
  exports) MUST be treated as untrusted; all values MUST be validated and sanitized before
  persistence. Vendor-specific adapters MUST be isolated behind a domain interface.

## Development Workflow & Quality Gates

### Pull Request Requirements

- All PRs MUST reference a spec or task ID (e.g., `T012`) in the title or description.
- PRs touching compliance-critical paths — dose calculations, RBAC, audit trail, or regulatory
  report generation — MUST have a second reviewer who is not the author.
- TypeScript type errors, ESLint violations, and failing tests are hard CI gates; PRs cannot
  merge in any of these states.

### CI Quality Gates (in order)

1. `tsc --noEmit` — zero type errors required.
2. ESLint with `@typescript-eslint/recommended` + `react-hooks/exhaustive-deps` — zero errors.
3. Vitest (or Jest) unit test suite — coverage floors enforced (100% compliance modules, 80% overall).
4. Integration test suite — all Lambda handler and API route tests MUST pass.
5. `cdk synth` — CDK stack MUST synthesize to valid CloudFormation without errors or warnings.
6. Compliance module gate — 100% pass rate; no skips permitted without tech-lead approval.

### Branching Strategy

- `main` — production-ready, branch-protected, requires passing CI and at minimum one approval.
- `feature/###-description` — all feature work (created by `/speckit-git-feature`).
- `hotfix/###-description` — critical production fixes; merged to `main` with immediate
  back-merge to any active feature branches.

## Governance

This constitution supersedes all other architectural guidance documents. Any practice, pattern,
or library choice that conflicts with a **NON-NEGOTIABLE** principle is prohibited regardless
of prior usage or existing code.

**Amendment Procedure**:
1. Author submits a proposed amendment as a PR modifying this file, including a rationale
   comment explaining the motivation and impact.
2. Amendment requires approval from the RSO domain lead and the engineering tech lead.
3. Once merged, the version is bumped according to the versioning policy below, and the
   Last Amended date is updated to the merge date.
4. All dependent templates (plan, spec, tasks) MUST be reviewed within one sprint of amendment
   to ensure consistency.

**Versioning Policy**:
- MAJOR: Removal or redefinition of a NON-NEGOTIABLE principle.
- MINOR: New principle added or existing principle materially expanded.
- PATCH: Clarification, wording improvement, or non-semantic refinement.

**Compliance Review**: This constitution MUST be reviewed against applicable regulatory updates
(NRC rulemaking, state agency guidance) at minimum annually, or upon any significant regulatory
change. The RSO is responsible for initiating that review and proposing necessary amendments.

**Version**: 1.0.0 | **Ratified**: 2026-05-24 | **Last Amended**: 2026-05-24
