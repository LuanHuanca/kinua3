# 8. Publicar en Amplify

Todo se hace desde el navegador, en la consola de AWS. No hacen falta claves: Amplify entra a la base y al S3 con su propio permiso.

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

Usa siempre la región **us-east-1 (N. Virginia)**. No todas las regiones ofrecen la base.

1. **Sube el código.** En el panel: Proyectos → Cambios → Subir.
2. **Crea el S3.** Consola de AWS → S3 → Crear bucket. Deja activado "Bloquear todo el acceso público". Anota el nombre.
3. **Crea la aplicación.** Consola de Amplify → Deploy from GitHub → elige solo el repositorio `kinua3` y la rama `main`. Nombre: `kinua`. No cambies las órdenes de compilación: están en `amplify.jsonc`. En esta primera versión la web dará error, porque aún no tiene base.
4. **Agrega la base y las fotos.** Abre CloudShell (el icono de terminal de la consola de AWS) y pega, con el nombre de tu bucket:

   ```bash
   BUCKET=nombre-de-tu-bucket
   aws amplifygen3 env edit --app kinua --env preview --deploy-on-fork-pull-request disable
   aws amplifygen3 app edit --app kinua --backend add
   aws amplifygen3 integration connect s3 --app kinua --env production --name kinua-fotos --id "$BUCKET"
   ```

5. **Vuelve a desplegar** producción desde la consola de Amplify. Ese despliegue crea las tablas con `migrations/`.
6. **Comprueba** que `https://TU-DIRECCION/salud` responde `{"ok":true}`.
7. **Crea tu cuenta** en la web y hazte administrador desde CloudShell:

   ```bash
   aws amplifygen3 db query "update personas set es_admin = 1 where correo = 'tu-correo'" --app kinua --env production
   ```

Con dominio propio, agrega la variable `URL_PUBLICA` con la dirección completa y vuelve a desplegar: es la que va en los QR.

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

- La conexión con la base de Amplify y con el S3 verdadero. Aquí se probó con PostgreSQL 16 y un S3 simulado.
- **El límite de intentos por dirección IP.** Usa el último valor de `X-Forwarded-For`. Si Amplify pone ahí una dirección suya, todos los visitantes contarían como uno. El límite por correo no depende de eso.
- Los correos no se verifican: cualquiera puede registrarse con uno ajeno.
- Aviso de `better-auth` (GHSA-q747-mqgr-4gh7): llega dentro del conector oficial `@aws-amplifygen3/db-js`. Afecta al registro por teléfono, que Kinua no usa. Actualizar el conector cuando AWS publique el arreglo.
