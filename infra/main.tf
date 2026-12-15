terraform {
  required_version = ">= 1.5.0"
  required_providers {
    aws = {
      source  = "hashicorp/aws"
      version = "~> 5.0"
    }
  }
}

provider "aws" {
  region = var.aws_region
}

variable "aws_region" {
  description = "AWS region for GitVerse infrastructure"
  default     = "us-east-1"
}

# ECR Repositories for Container Images
resource "aws_ecr_repository" "gitverse_api" {
  name                 = "gitverse-api"
  image_tag_mutability = "MUTABLE"
}

resource "aws_ecr_repository" "gitverse_web" {
  name                 = "gitverse-web"
  image_tag_mutability = "MUTABLE"
}

# S3 Bucket for Exported Portfolios & Static Assets
resource "aws_s3_bucket" "portfolio_bucket" {
  bucket = "gitverse-portfolios-prod"
}

# CloudFront Distribution for Global Low-Latency CDN
resource "aws_cloudfront_distribution" "s3_distribution" {
  origin {
    domain_name = aws_s3_bucket.portfolio_bucket.bucket_regional_domain_name
    origin_id   = "S3-gitverse-portfolios"
  }

  enabled             = true
  is_ipv6_enabled     = true
  default_root_object = "index.html"

  default_cache_behavior {
    allowed_methods  = ["GET", "HEAD"]
    cached_methods   = ["GET", "HEAD"]
    target_origin_id = "S3-gitverse-portfolios"

    forwarded_values {
      query_string = false
      cookies {
        forward = "none"
      }
    }

    viewer_protocol_policy = "redirect-to-https"
    min_ttl                = 0
    default_ttl            = 86400
    max_ttl                = 31536000
  }

  restrictions {
    geo_restriction {
      restriction_type = "none"
    }
  }

  viewer_certificate {
    cloudfront_default_certificate = true
  }
}

# ECS Fargate Cluster for Serverless Container Execution
resource "aws_ecs_cluster" "gitverse_cluster" {
  name = "gitverse-production-cluster"
}