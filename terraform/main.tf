# --------------------------------------------------------------------------
# DynamoDB — items table
# --------------------------------------------------------------------------
module "dynamodb" {
  source = "./modules/dynamodb"

  project_name = var.project_name
  environment  = var.environment
}

# --------------------------------------------------------------------------
# IAM — Lambda execution role with scoped DynamoDB access
# --------------------------------------------------------------------------
module "iam" {
  source = "./modules/iam"

  project_name       = var.project_name
  environment        = var.environment
  dynamodb_table_arn = module.dynamodb.table_arn
}

# --------------------------------------------------------------------------
# Lambda — bundles ../backend/dist and deploys Node.js 20 function
# --------------------------------------------------------------------------
module "lambda" {
  source = "./modules/lambda"

  project_name = var.project_name
  environment  = var.environment
  source_dir   = var.lambda_source_dir
  role_arn     = module.iam.lambda_role_arn
  table_name   = module.dynamodb.table_name
}

# --------------------------------------------------------------------------
# API Gateway — HTTP API with CRUD routes integrated to Lambda
# --------------------------------------------------------------------------
module "apigateway" {
  source = "./modules/apigateway"

  project_name         = var.project_name
  environment          = var.environment
  lambda_invoke_arn    = module.lambda.invoke_arn
  lambda_function_name = module.lambda.function_name
}
