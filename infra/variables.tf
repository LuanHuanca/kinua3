variable "region" {
  description = "Región de AWS. La base de Amplify no está en todas."
  type        = string
  default     = "us-east-1"

  validation {
    condition = contains([
      "us-east-1", "us-east-2", "us-west-2", "ap-south-1", "ap-southeast-2",
      "ap-northeast-1", "eu-west-1", "eu-west-2", "eu-north-1",
    ], var.region)
    error_message = "Amplify no ofrece su base de datos en esa región."
  }
}

variable "nombre" {
  description = "Nombre de la aplicación. Tiene que ser el mismo que en amplify.jsonc."
  type        = string
  default     = "kinua"
}

variable "repositorio" {
  description = "Dirección HTTPS del repositorio de GitHub."
  type        = string
  default     = "https://github.com/LuanHuanca/kinua3"
}

variable "rama" {
  description = "Rama que se publica en producción."
  type        = string
  default     = "main"
}
