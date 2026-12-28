output "bucket_fotos" {
  description = "S3 privado de las fotos."
  value       = aws_s3_bucket.fotos.bucket
}

output "consola" {
  description = "La aplicación en la consola de Amplify."
  value       = "https://${var.region}.console.aws.amazon.com/amplifygen3/apps/${var.nombre}"
}

output "publicar" {
  description = "Orden para la primera publicación. Se ejecuta en la raíz del repositorio."
  value       = "aws amplifygen3 deploy --app ${var.nombre} --env production --region ${var.region}"
}
