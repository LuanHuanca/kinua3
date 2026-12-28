data "aws_caller_identity" "actual" {}

locals {
  cuenta = data.aws_caller_identity.actual.account_id
  app    = "arn:aws:amplifygen3:${var.region}:${local.cuenta}:app/${var.nombre}"

  # Amplify exige estos dos entornos. Solo producción usa el S3.
  entornos = toset(["production", "preview"])
}

# ── Fotos ──

resource "aws_s3_bucket" "fotos" {
  bucket_prefix = "${var.nombre}-fotos-"

  lifecycle {
    prevent_destroy = true
  }
}

resource "aws_s3_bucket_public_access_block" "fotos" {
  bucket                  = aws_s3_bucket.fotos.id
  block_public_acls       = true
  block_public_policy     = true
  ignore_public_acls      = true
  restrict_public_buckets = true
}

# ── Permisos: un rol por entorno, solo con lo que usa la web ──

data "aws_iam_policy_document" "confianza" {
  for_each = local.entornos

  statement {
    actions = ["sts:AssumeRole"]

    principals {
      type        = "Service"
      identifiers = ["amplifygen3.amazonaws.com"]
    }
    condition {
      test     = "StringEquals"
      variable = "aws:SourceAccount"
      values   = [local.cuenta]
    }
    condition {
      test     = "ArnLike"
      variable = "aws:SourceArn"
      values   = ["${local.app}/environment/${each.key}", "${local.app}/environment/${each.key}/*"]
    }
  }
}

data "aws_iam_policy_document" "permisos" {
  for_each = local.entornos

  statement {
    sid       = "Base"
    actions   = ["amplifygen3:Connect"]
    resources = ["${local.app}/environment/${each.key}/branch/*"]
  }
  statement {
    sid       = "EntrarALaBase"
    actions   = ["signin:CreateOAuth2Token"]
    resources = ["arn:aws:signin:*:*:service-principal/amplifygen3.amazonaws.com"]
  }
  statement {
    sid       = "Cache"
    actions   = ["amplifygen3:StartCacheRevalidation"]
    resources = ["${local.app}/environment/${each.key}", "${local.app}/environment/${each.key}/*"]
  }
  statement {
    sid       = "Registros"
    actions   = ["logs:CreateLogGroup", "logs:CreateLogStream", "logs:PutLogEvents"]
    resources = ["arn:aws:logs:${var.region}:${local.cuenta}:log-group:/aws/amplifygen3/${var.nombre}/${each.key}/*"]
  }

  dynamic "statement" {
    for_each = each.key == "production" ? [1] : []
    content {
      sid       = "Fotos"
      actions   = ["s3:GetObject", "s3:PutObject", "s3:DeleteObject"]
      resources = ["${aws_s3_bucket.fotos.arn}/*"]
    }
  }
  dynamic "statement" {
    for_each = each.key == "production" ? [1] : []
    content {
      # Sin él, S3 responde «prohibido» en vez de «no existe» cuando falta una foto.
      sid       = "ListarFotos"
      actions   = ["s3:ListBucket"]
      resources = [aws_s3_bucket.fotos.arn]
    }
  }
}

resource "aws_iam_role" "entorno" {
  for_each           = local.entornos
  name               = "${var.nombre}-${each.key}"
  assume_role_policy = data.aws_iam_policy_document.confianza[each.key].json
}

resource "aws_iam_role_policy" "entorno" {
  for_each = local.entornos
  name     = "kinua"
  role     = aws_iam_role.entorno[each.key].id
  policy   = data.aws_iam_policy_document.permisos[each.key].json
}

# ── Web y base de datos. La compilación y los límites de la base están en amplify.jsonc ──

resource "awscc_amplifygen3_app" "kinua" {
  app_name = var.nombre

  # Crea el PostgreSQL. Quitar este bloque borra la base con todos sus datos.
  backend = {}

  source_config = {
    git_hub_source = {
      repository_url    = var.repositorio
      production_branch = var.rama
    }
  }

  production_environment = {
    environment_role_arn             = aws_iam_role.entorno["production"].arn
    environment_role_permission_mode = "SCOPED"
    source_config = {
      git_source = {
        branch_match_patterns     = [var.rama]
        deployment_trigger_events = ["PUSH"]
      }
    }
  }

  preview_environment = {
    environment_role_arn             = aws_iam_role.entorno["preview"].arn
    environment_role_permission_mode = "SCOPED"
    # Sin copias ajenas del repositorio (FORK_PULL_REQUEST): Amplify no las admite junto a una base.
    source_config = {
      git_source = {
        branch_match_patterns     = ["*", "!${var.rama}"]
        deployment_trigger_events = ["PUSH"]
      }
    }
  }

  depends_on = [aws_iam_role_policy.entorno]

  lifecycle {
    prevent_destroy = true
  }
}

resource "awscc_amplifygen3_integration_configuration" "fotos" {
  integration_name    = "${var.nombre}-fotos"
  integration_type_id = "aws:s3:bucket"
  resource_configuration = {
    s3 = { bucket_arn = aws_s3_bucket.fotos.arn }
  }

  # Amplify comprueba el S3 con su rol AmplifyGen3ServiceRole: primero la aplicación.
  depends_on = [awscc_amplifygen3_app.kinua]
}

# Da a la web BUCKET_NAME y BUCKET_REGION.
resource "awscc_amplifygen3_integration_connection" "fotos" {
  environment_arn = awscc_amplifygen3_app.kinua.production_environment.environment_arn
  integration_arn = awscc_amplifygen3_integration_configuration.fotos.integration_arn
}
