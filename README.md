# Terraform_serverless_backend

Sample serverless CRUD API on AWS, provisioned with Terraform. A single Node.js 20 Lambda (TypeScript) handles all routes and reads/writes a DynamoDB `items` table. API Gateway HTTP API fronts the Lambda.

```
 Client ── HTTPS ──▶ API Gateway (HTTP API) ──▶ Lambda (Node.js 20, TS) ──▶ DynamoDB
                         │
                         └── CloudWatch access logs
```

## Routes

| Method | Path           | Purpose         |
|--------|----------------|-----------------|
| GET    | `/items`       | List items      |
| POST   | `/items`       | Create an item  |
| GET    | `/items/{id}`  | Get one item    |
| PUT    | `/items/{id}`  | Update an item  |
| DELETE | `/items/{id}`  | Delete an item  |

Item shape:

```json
{
  "id": "uuid",
  "name": "string",
  "data": { "any": "json" },
  "createdAt": "ISO-8601",
  "updatedAt": "ISO-8601"
}
```

## Repository layout

```
.
├── backend/                    # Lambda source (TypeScript)
│   ├── src/handler.ts          # CRUD handler
│   ├── package.json            # esbuild + AWS SDK v3 (dev-only — runtime provides SDK)
│   └── tsconfig.json
└── terraform/
    ├── main.tf                 # Wires modules together
    ├── variables.tf
    ├── outputs.tf
    ├── providers.tf            # AWS provider + default tags
    ├── backend.tf              # Remote state backend (configure before init)
    ├── terraform.tfvars.example
    └── modules/
        ├── dynamodb/           # Pay-per-request table, PITR + SSE enabled
        ├── iam/                # Lambda execution role + scoped DynamoDB policy
        ├── lambda/             # Lambda function + log group, bundle via archive_file
        └── apigateway/         # HTTP API, routes, CORS, stage, access logs
```

## Prerequisites

- Terraform `>= 1.5`
- Node.js `>= 20`
- AWS credentials with permission to manage Lambda, API Gateway, DynamoDB, IAM and CloudWatch Logs

## Deploy

```sh
# 1. Build the Lambda bundle
cd backend
npm install
npm run build          # emits dist/handler.js (bundled, minified, CJS)
cd ..

# 2. Configure Terraform
cd terraform
cp terraform.tfvars.example terraform.tfvars
# (edit terraform.tfvars and optionally backend.tf for remote state)
terraform init
terraform plan
terraform apply
```

After apply, the output `api_endpoint` is your API base URL.

## Try it out

```sh
API=$(terraform output -raw api_endpoint)

# Create
curl -sX POST "$API/items" \
  -H 'content-type: application/json' \
  -d '{"name":"first","data":{"hello":"world"}}'

# List
curl -s "$API/items"

# Get one
curl -s "$API/items/<id>"

# Update
curl -sX PUT "$API/items/<id>" \
  -H 'content-type: application/json' \
  -d '{"name":"renamed"}'

# Delete
curl -sX DELETE "$API/items/<id>" -i
```

## How the Lambda is packaged

The `backend/` project uses [esbuild](https://esbuild.github.io/) to produce a single `dist/handler.js` bundle. `@aws-sdk/*` is marked `--external` because the Node.js 20 Lambda runtime provides AWS SDK v3 — this keeps the deployment zip small.

The `lambda` Terraform module zips `../backend/dist` via the `archive_file` data source, so **rebuild the bundle before each `terraform apply`** if you've changed the handler. The `source_code_hash` input ensures Terraform detects changes and redeploys the function.

## Teardown

```sh
cd terraform
terraform destroy
```

## Notes & production considerations

This is deliberately a minimal sample. For real workloads you would likely want:

- Auth (JWT authorizer, Cognito, or IAM on API Gateway)
- Input validation (zod / ajv) and stricter error shapes
- Structured logging + tracing (AWS Lambda Powertools or OpenTelemetry)
- A custom domain + ACM cert on the API
- Separate IAM policies for read vs write if you split handlers per route
- A secondary index on DynamoDB if you need non-`id` queries
- CI that builds the bundle, runs `terraform plan`, and posts the plan for review
