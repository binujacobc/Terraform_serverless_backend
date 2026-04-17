output "api_endpoint" {
  description = "Base URL of the deployed HTTP API. Append /items to hit CRUD routes."
  value       = module.apigateway.api_endpoint
}

output "lambda_function_name" {
  description = "Lambda function name"
  value       = module.lambda.function_name
}

output "dynamodb_table_name" {
  description = "DynamoDB table name"
  value       = module.dynamodb.table_name
}
