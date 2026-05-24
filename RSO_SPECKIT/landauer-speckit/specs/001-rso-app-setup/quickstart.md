# Quickstart: 001-rso-app-setup

**Branch**: `001-rso-app-setup` | **Date**: 2026-05-24

---

## Prerequisites

| Tool | Version | Purpose |
|------|---------|---------|
| Node.js | 20.x LTS | Frontend + Lambda runtime |
| npm | 10.x | Package management |
| AWS CLI | 2.x | AWS operations |
| AWS SAM CLI | 1.x | Local Lambda testing + deployment |
| Docker | 24+ | SAM local invoke (Lambda container) |
| Git | 2.x | Version control |

AWS account with the following IAM permissions for deployment:
- DynamoDB (create tables, manage indexes, KMS key association)
- Lambda (create/update functions)
- API Gateway (create HTTP API)
- Cognito (create user pool, groups)
- S3 (create bucket, manage objects)
- CloudWatch (alarms, log groups, custom metrics)
- X-Ray (sampling rules)
- KMS (create CMKs)
- IAM (create roles for Lambda execution)

---

## Repository Layout

```text
landauer-speckit/
├── frontend/                    # React + Vite + TypeScript + Tailwind
│   ├── src/
│   │   ├── components/          # Reusable UI components
│   │   ├── pages/               # Route-level page components
│   │   ├── hooks/               # Custom React hooks
│   │   ├── services/            # API client (TanStack Query wrappers)
│   │   ├── domain/              # Pure TS: dose calculations, unit conversion
│   │   │   ├── regulatory-limits.ts
│   │   │   └── units.ts
│   │   └── types/               # Shared TypeScript interfaces
│   ├── tests/
│   │   ├── unit/
│   │   └── integration/
│   ├── vite.config.ts
│   ├── tailwind.config.ts
│   └── tsconfig.json
│
├── backend/                     # Lambda handlers + services
│   ├── src/
│   │   ├── handlers/            # Lambda entry points (one per route group)
│   │   ├── services/            # Business logic (workers, doses, reports)
│   │   ├── domain/              # Compliance calculations (pure TS)
│   │   │   ├── dose-accumulator.ts
│   │   │   ├── alara-checker.ts
│   │   │   └── regulatory-limits.ts
│   │   ├── models/              # DynamoDB item types + mappers
│   │   ├── middleware/          # Auth, RBAC, logging, error boundary
│   │   └── audit/               # Audit log writer (synchronous)
│   ├── tests/
│   │   ├── unit/
│   │   └── integration/
│   ├── template.yaml            # SAM template
│   └── tsconfig.json
│
├── specs/                       # Spec Kit design artifacts
│   └── 001-rso-app-setup/
└── .specify/                    # Spec Kit configuration
```

---

## Local Setup

### 1. Clone and install dependencies

```bash
git clone <repo-url>
cd landauer-speckit

# Frontend
cd frontend && npm install && cd ..

# Backend
cd backend && npm install && cd ..
```

### 2. Configure environment variables

```bash
# frontend/.env.local (never commit)
VITE_API_BASE_URL=http://localhost:3001
VITE_COGNITO_USER_POOL_ID=us-east-1_XXXXXXXXX
VITE_COGNITO_CLIENT_ID=XXXXXXXXXXXXXXXXXXXXXXXXXX
VITE_COGNITO_REGION=us-east-1

# backend/.env.local (never commit — used by SAM local)
DYNAMODB_TABLE_NAME=LandauerRSO-local
COGNITO_USER_POOL_ID=us-east-1_XXXXXXXXX
COGNITO_CLIENT_ID=XXXXXXXXXXXXXXXXXXXXXXXXXX
AWS_REGION=us-east-1
LOG_LEVEL=DEBUG
ENVIRONMENT=local
```

### 3. Start local DynamoDB (Docker)

```bash
docker run -d -p 8000:8000 amazon/dynamodb-local
```

Create the table locally:

```bash
aws dynamodb create-table \
  --table-name LandauerRSO-local \
  --attribute-definitions \
    AttributeName=PK,AttributeType=S \
    AttributeName=SK,AttributeType=S \
    AttributeName=GSI1PK,AttributeType=S \
    AttributeName=GSI1SK,AttributeType=S \
  --key-schema \
    AttributeName=PK,KeyType=HASH \
    AttributeName=SK,KeyType=RANGE \
  --global-secondary-indexes \
    '[{"IndexName":"GSI1","KeySchema":[{"AttributeName":"GSI1PK","KeyType":"HASH"},{"AttributeName":"GSI1SK","KeyType":"RANGE"}],"Projection":{"ProjectionType":"ALL"},"ProvisionedThroughput":{"ReadCapacityUnits":5,"WriteCapacityUnits":5}}]' \
  --provisioned-throughput ReadCapacityUnits=5,WriteCapacityUnits=5 \
  --endpoint-url http://localhost:8000
```

### 4. Start local API (SAM)

```bash
cd backend
sam build
sam local start-api --env-vars .env.local --port 3001
```

### 5. Start frontend dev server

```bash
cd frontend
npm run dev
# Opens at http://localhost:5173
```

---

## Running Tests

### Frontend

```bash
cd frontend

# Unit tests (watch mode)
npm run test

# Coverage report (enforces 80% overall, 100% domain/)
npm run test:coverage
```

### Backend

```bash
cd backend

# Unit tests
npm run test

# Coverage report
npm run test:coverage

# Integration tests (requires local DynamoDB + SAM local running)
npm run test:integration
```

### All tests (CI mode)

```bash
# From repo root
npm run test:all
```

---

## Deployment

### First-time deployment (per environment)

```bash
cd backend

# Bootstrap SAM (first time only)
sam deploy --guided --config-env dev

# Answer prompts:
#   Stack Name: landauer-rso-dev
#   Region: us-east-1
#   Confirm changes before deploy: Y
#   Allow SAM CLI IAM role creation: Y
#   Save to samconfig.toml: Y
```

### Subsequent deployments

```bash
cd backend
sam build && sam deploy --config-env dev
```

### Frontend deployment (S3 + CloudFront)

```bash
cd frontend
npm run build

# Upload to S3 bucket (created by SAM stack)
aws s3 sync dist/ s3://landauer-rso-<env>-frontend/ --delete

# Invalidate CloudFront cache
aws cloudfront create-invalidation \
  --distribution-id <DISTRIBUTION_ID> \
  --paths "/*"
```

---

## CI/CD Gates (GitHub Actions)

The `.github/workflows/ci.yml` pipeline runs on every PR:

1. `tsc --noEmit` — frontend and backend
2. ESLint — zero errors required
3. Frontend unit tests — 80% coverage floor, 100% for `domain/`
4. Backend unit tests — 80% coverage floor, 100% for `domain/`
5. `sam validate` — SAM template must be valid
6. `sam build` — must compile without errors
7. Integration tests — against local DynamoDB + SAM local

---

## Cognito Setup (one-time, per environment)

```bash
# Create User Pool
aws cognito-idp create-user-pool \
  --pool-name LandauerRSO-<env> \
  --policies '{"PasswordPolicy":{"MinimumLength":12,"RequireUppercase":true,"RequireLowercase":true,"RequireNumbers":true,"RequireSymbols":true}}' \
  --mfa-configuration OPTIONAL \
  --auto-verified-attributes email

# Create the three required groups
aws cognito-idp create-group --user-pool-id <pool-id> --group-name RSO
aws cognito-idp create-group --user-pool-id <pool-id> --group-name Reviewer
aws cognito-idp create-group --user-pool-id <pool-id> --group-name Auditor
```

---

## Key Development Conventions

- All dose values stored and passed internally in **millisieverts (mSv)**; conversions via
  `frontend/src/domain/units.ts` and `backend/src/domain/units.ts`
- Regulatory limits accessed only via named constants in `regulatory-limits.ts`; never hardcoded
- All Lambda handlers use `@aws-lambda-powertools/logger` — `console.log` is prohibited
- Audit log writes are synchronous within the handler; never fire-and-forget
- PII (email, name) in DynamoDB is stored under KMS-encrypted attribute paths
