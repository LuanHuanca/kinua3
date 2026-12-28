terraform {
  required_version = ">= 1.15.6, < 2.0.0"

  required_providers {
    aws = {
      source  = "hashicorp/aws"
      version = "6.75.0"
    }
    # El nuevo Amplify solo está en este proveedor, también oficial de HashiCorp.
    awscc = {
      source  = "hashicorp/awscc"
      version = "1.112.0"
    }
  }
}

provider "aws" {
  region = var.region
}

provider "awscc" {
  region = var.region
}
