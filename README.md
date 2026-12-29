# Kinua (nombre provisional)

Web para los eventos locales de la comunidad: registra quién asiste, da puntos y badges, propone retos con fotos y guarda la historia de cada persona durante todo el año.

**Estado:** primera versión funcionando, con datos de ejemplo. Lo que falta está en el [plan](docs/06-plan.md).

## Usarla

En la carpeta del proyecto, con Node 24 o superior:

```bash
npm ci --ignore-scripts
git config core.hooksPath .githooks   # activa commitlint
cp .env.example .env                  # puerto y dirección pública
npm run build
npm start
```

| Comando | Para qué |
|---|---|
| `npm run admin -- correo "Nombre"` | Crea un administrador y da su enlace de entrada |
| `npm run demo` | Carga datos inventados |
| `npm run check` | Tipos y pruebas de las reglas |
| `npm run e2e` | Recorrido completo; antes, `npm run build` |
| `npm run crud` | Crear, ver, editar y borrar con cada rol, y permisos |
| `npm run cuentas` | Alta con código, recuperación y entrada con Google |
| `npm run estres` | 200 personas a la vez y golpes simultáneos |
| `npm run test:pg`, `e2e:pg`, `crud:pg`, `cuentas:pg` y `estres:pg` | Lo mismo con PostgreSQL ([cómo](docs/08-amplify.md#probar-con-postgresql)) |
| `npm run build:amplify` | Compila el paquete para Amplify |

## Dónde funciona

| | Servidor propio | Amplify |
|---|---|---|
| Base | SQLite, en `datos/` | PostgreSQL incluido |
| Fotos | `datos/fotos` | S3 privado |

Es el mismo código: elige según las variables del entorno. Los datos de un sitio no pasan al otro.

Publicar en la nube: [8. Amplify](docs/08-amplify.md), con el Terraform de `infra/`. Servidor propio, copias de seguridad y arranque automático: [7. Operación](docs/07-operacion.md).

## La idea en una frase

> Kinua servía para **un gran evento**. Esto sirve para **todos los eventos del año**: una sola cuenta por persona, que va sumando.

## Documentos

| Documento | Qué responde |
|---|---|
| [1. La idea](docs/01-idea.md) | Para quién es, qué hace y qué no hace |
| [2. Puntos, badges y retos](docs/02-puntos-badges-retos.md) | Las reglas del juego |
| [3. Pantallas](docs/03-pantallas.md) | Qué ve cada persona y con qué estilo |
| [4. Datos y arquitectura](docs/04-datos-y-arquitectura.md) | Cómo se construye |
| [5. Privacidad y marca](docs/05-privacidad-y-marca.md) | Fotos, datos personales y uso de la marca AWS |
| [6. Plan](docs/06-plan.md) | Qué está hecho y qué falta |
| [7. Operación](docs/07-operacion.md) | Servidor propio, copias y día del evento |
| [8. Amplify](docs/08-amplify.md) | Publicar en la nube |
| [9. Pruebas](docs/09-pruebas.md) | Resultados y guion para probar en el navegador |

Diagramas: [recorrido del asistente](docs/recorrido.diagrama) y [arquitectura](docs/arquitectura.diagrama).

## Proyectos de referencia

- [Kinua](https://github.com/JuanJoseMirandaM/kinua): puntos por códigos QR y canje de swag.
- [AWS Community Day Kit](https://github.com/heysebitas/aws-community-day-kit): pasaporte digital, sellos y panel del equipo.

Hay una copia de consulta en `referencias/`. No forma parte de este proyecto y git la ignora.
