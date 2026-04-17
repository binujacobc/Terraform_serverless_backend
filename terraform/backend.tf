terraform {
  # Configure a remote backend of your choice before running `terraform init`.
  #
  # Example (S3 + DynamoDB lock):
  #
  # backend "s3" {
  #   bucket         = "my-terraform-state"
  #   key            = "serverless-backend/terraform.tfstate"
  #   region         = "eu-west-2"
  #   dynamodb_table = "my-terraform-locks"
  #   encrypt        = true
  # }
}
