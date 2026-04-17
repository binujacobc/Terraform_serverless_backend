variable "project_name" {
  description = "Project name used for resource naming"
  type        = string
}

variable "environment" {
  description = "Deployment environment"
  type        = string
}

variable "lambda_invoke_arn" {
  description = "Invoke ARN of the Lambda function"
  type        = string
}

variable "lambda_function_name" {
  description = "Name of the Lambda function (for lambda_permission)"
  type        = string
}

variable "cors_allow_origins" {
  description = "List of origins allowed for CORS"
  type        = list(string)
  default     = ["*"]
}
