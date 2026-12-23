# 4. Datos y arquitectura

## Recomendación

Una **aplicación nueva**, que toma ideas de Kinua y piezas concretas del kit.

| Opción | A favor | En contra |
|---|---|---|
| Copiar Kinua | Ya tiene puntos y canje | Muchas piezas en AWS y sin archivo de licencia |
| Copiar el kit | Pasaporte y panel listos, licencia MIT | Pensado para un evento por base de datos |
| **App nueva** | Hecha para muchos eventos | Hay que construir la base |

El kit recomienda una base de datos nueva por cada edición. Aquí se necesita lo contrario: una sola base que una todos los eventos.

## Piezas

- **Next.js con TypeScript:** pantallas y servidor en un solo proyecto. Es la misma tecnología del kit, así que se pueden adaptar partes suyas.
- **PostgreSQL:** base de datos. Va bien para rankings, reportes y para impedir puntos duplicados.
- **Amazon S3, privado:** fotos.
- **Amazon SES:** correo con el código de entrada.

Un servidor pequeño es suficiente para eventos locales. No hacen falta microservicios.

Las versiones exactas se elegirán al empezar el código, con las reglas de seguridad del proyecto: fuentes oficiales, versiones fijas, mínimo 7 días publicadas e instalación sin scripts.

## Datos principales

| Tabla | Qué guarda |
|---|---|
| `personas` | Correo, nombre, foto, enlaces, privacidad y rol en el sistema |
| `eventos` | Nombre, fecha, lugar, color y estado |
| `charlas` | Evento, título, horario y código QR |
| `participaciones` | Persona, evento, papel (asistente, voluntario, speaker) y hora de check-in |
| `asistencias_charla` | Persona, charla y hora |
| `evaluaciones` | Persona, charla, nota y comentario |
| `retos` | Tipo, instrucciones, puntos y fechas; el evento es opcional |
| `envios_reto` | Persona, reto, respuesta o foto, estado y revisor |
| `movimientos` | Cada suma o resta de puntos |
| `badges` / `badges_persona` | Catálogo y quién ganó cada uno |
| `articulos` / `canjes` | Swag, existencias y entregas |
| `auditoria` | Acciones delicadas del equipo |

## Reglas que no se pueden romper

1. **El libro de movimientos es la verdad.** XP y saldo salen de sumar `movimientos`. Nada se borra: un error se corrige con otro movimiento.
2. **Una acción, un pago.** `movimientos` tiene una clave única con persona, acción y referencia. Dos toques seguidos no pagan doble.
3. **Canje completo o nada.** Saldo, existencias y entrega cambian en una sola transacción.
4. **Los permisos se revisan en el servidor.** Ocultar un botón no es seguridad.
5. **El QR personal no contiene datos.** Solo un identificador aleatorio que se puede cambiar.

Las reglas 2 y 4 salen de leer Kinua. Al reclamar, primero consulta si el código se usó y después lo guarda, así que dos peticiones simultáneas podrían pagar doble. Y la función que descuenta puntos tiene pendiente comprobar que quien la llama es organizador.

## Fotos

- Tipos permitidos: JPG, PNG y WebP. Máximo 10 MB. Las fotos HEIC de iPhone se deben probar pronto.
- El servidor comprueba que sea una imagen, la reduce y **elimina la ubicación GPS**.
- El original no se guarda.
- Se muestran con enlaces temporales.

## Si falla el internet del lugar

- El equipo lleva un teléfono con datos móviles.
- Cada QR tiene un código corto que se puede escribir.
- Como último recurso, lista en papel. El organizador puede registrar después una asistencia a mano.

## Referencias útiles del kit

- Pasaporte: `src/app/[locale]/pasaporte/`
- Escáneres del panel: `src/app/[locale]/admin/escaner/`
- Temas y contraste: `src/config/temas.ts`

Si se copia código del kit, hay que conservar su aviso de licencia MIT.
