variable "project_name" {
  description = "Project name used for resource naming"
  type        = string
}

variable "environment" {
  description = "Deployment environment"
  type        = string
}

variable "source_dir" {
  description = "Path to the built Lambda bundle directory (containing handler.js)"
  type        = string
}

variable "role_arn" {
  description = "ARN of the Lambda execution role"
  type        = string
}

variable "table_name" {
  description = "DynamoDB table name passed to the handler via environment"
  type        = string
}

variable "timeout_seconds" {
  description = "Lambda timeout in seconds"
  type        = number
  default     = 10
}

variable "memory_size" {
  description = "Lambda memory size in MB"
  type        = number
  default     = 256
}

variable "log_retention_days" {
  description = "CloudWatch log retention in days"
  type        = number
  default     = 14
}
