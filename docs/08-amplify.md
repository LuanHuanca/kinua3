# 8. Publicar en Amplify

Todo se hace desde el navegador, en la consola de AWS, con Terraform. No hacen falta claves: Amplify entra a la base y al S3 con su propio permiso.

## Qué se crea

| Pieza | Dónde queda | Costo |
|---|---|---|
| Web | Amplify | Plan Basic, gratis |
| Base PostgreSQL | Incluida en Amplify | Plan Basic, gratis hasta 1 GB |
| Fotos | Un S3 privado de tu cuenta | Aparte, según uso |

**Límites del plan Basic:**

- Tras **7 días sin visitas, Amplify pausa la base** y no vuelve sola. Se reactiva con la orden de abajo, o se evita con el plan Pro (20 USD al mes).
- No permite volver la base a un momento anterior. Pro guarda 7 días.

Conviene crear antes una alerta de gasto en AWS Budgets.

## Pasos

Terraform crea lo necesario con los archivos de `infra/`: el S3, dos permisos (producción y pruebas), la aplicación con su base y la conexión entre ellas. Lo ejecuta una persona con permisos de administración en la cuenta de AWS.

1. **Sube el código.** En el panel: Proyectos → Cambios → Subir.
2. **Da acceso a GitHub.** Abre la [página de conexión de Amplify](https://us-east-1.console.aws.amazon.com/amplifygen3/create?provider=github&region=us-east-1&source=git) con la misma cuenta de AWS, e instala la aplicación de GitHub en la cuenta dueña del repositorio, solo para `kinua3`. Termina cuando `kinua3` aparece en la lista de repositorios. No crees la aplicación ahí: la crea Terraform. Sin este paso, Terraform responde `The Git account is not connected for use`.
3. **Abre CloudShell** (el icono de terminal de la consola de AWS), en la región **us-east-1**, e instala Terraform comprobando su suma:

   ```bash
   V=1.17.3; Z=terraform_${V}_linux_amd64.zip
   mkdir -p ~/bin /tmp/tfzip && cd /tmp/tfzip
   curl -fsSO https://releases.hashicorp.com/terraform/$V/$Z
   curl -fsSO https://releases.hashicorp.com/terraform/$V/terraform_${V}_SHA256SUMS
   sha256sum -c --ignore-missing terraform_${V}_SHA256SUMS && unzip -o $Z terraform -d ~/bin
   ```

4. **Crea todo.** También en CloudShell. Si el repositorio es privado, `git clone` pedirá entrar a GitHub.

   ```bash
   cd ~ && git clone https://github.com/LuanHuanca/kinua3.git
   cd kinua3/infra
   export TF_DATA_DIR=/tmp/tf   # los proveedores no caben en el disco de CloudShell
   ~/bin/terraform init
   ~/bin/terraform plan -out=kinua.tfplan
   ```

   Debe decir `9 to add, 0 to change, 0 to destroy`. Si es así:

   ```bash
   ~/bin/terraform apply kinua.tfplan
   ```

5. **Publica.** Crear la aplicación no la publica. Este despliegue crea también las tablas, con `migrations/`:

   ```bash
   cd ~/kinua3 && aws amplifygen3 deploy --app kinua --env production --region us-east-1
   ```

   Después, cada subida a `main` publica sola.
6. **Comprueba** que `https://TU-DIRECCION/salud` responde `{"ok":true}`.
7. **Crea tu cuenta** en la web y hazte administrador desde CloudShell:

   ```bash
   aws amplifygen3 db query "update personas set es_admin = 1 where correo = 'tu-correo'" --app kinua --env production
   ```

Con dominio propio, agrega la variable `URL_PUBLICA` con la dirección completa y vuelve a desplegar: es la que va en los QR.

## Cuidados con Terraform

- **Guarda `infra/terraform.tfstate`.** Es la lista de lo que creó. No va a git. Descarga una copia (CloudShell → Actions → Download file): CloudShell borra su disco tras 120 días sin uso.
- **No quites `backend = {}`** de `infra/main.tf`: borraría la base con sus datos.
- `terraform destroy` se detiene a propósito: el S3 y la aplicación están protegidos con `prevent_destroy`.
- Si falla a medias, corrige la causa y repite `plan` y `apply`: continúa donde quedó.
- Si falta la credencial, ejecuta `eval "$(aws configure export-credentials --format env)"` y repite.

## Si la base se pausó

```bash
aws amplifygen3 backend resume --app kinua
```

## Cambiar las tablas

1. Añade una migración al final de `src/lib/esquema.ts` (SQLite).
2. Añade la equivalente en `migrations/`, con fecha posterior. Un archivo ya publicado no se edita.
3. Ejecuta las pruebas en los dos motores.

## Probar con PostgreSQL

Con cualquier PostgreSQL de pruebas. Cada orden crea su propia base y la borra al terminar:

```bash
export KINUA_PG_PRUEBAS=postgres://usuario@127.0.0.1:5432/postgres
npm run test:pg
npm run build && npm run e2e:pg
```

`E2E_PAQUETE=.amplify/compute/default` repite el recorrido contra lo que genera `npm run build:amplify`.

## Pendiente de comprobar en la cuenta real

- **El Terraform.** Se validó y se simuló el plan, pero no se ha ejecutado contra AWS. Lo más dudoso es si los permisos mínimos de `infra/main.tf` bastan, sobre todo el de la caché.
- La conexión con la base de Amplify y con el S3 verdadero. Aquí se probó con PostgreSQL 16 y un S3 simulado.
- **El límite de intentos por dirección IP.** Usa el último valor de `X-Forwarded-For`. Si Amplify pone ahí una dirección suya, todos los visitantes contarían como uno. El límite por correo no depende de eso.
- Los correos no se verifican: cualquiera puede registrarse con uno ajeno.
- Aviso de `better-auth` (GHSA-q747-mqgr-4gh7): llega dentro del conector oficial `@aws-amplifygen3/db-js`. Afecta al registro por teléfono, que Kinua no usa. Actualizar el conector cuando AWS publique el arreglo.
