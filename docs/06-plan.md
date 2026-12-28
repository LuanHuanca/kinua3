# 6. Plan

## Hecho

- **Asistencia:** cuentas, comunidades, eventos, charlas, puerta y QR.
- **Juego:** puntos, niveles, badges, evaluaciones, ranking y swag.
- **Retos:** foto, enlace, código y pregunta; revisión y muro con aplausos.
- **Año:** reporte por comunidad y descarga para Excel.

## Siguiente

| Fase | Qué incluye | Qué hace falta |
|---|---|---|
| A. Ensayo | Probar con 3 o 4 personas en sus teléfonos | Que estén en la red Tailscale |
| B. Publicación | Amplify y dominio propio | Seguir la [guía](08-amplify.md) en tu cuenta de AWS |
| C. Meetup | Traer listas de eventos pasados | Una lista exportada |
| D. Correo | Recuperar contraseña y avisar de retos aprobados | Servicio de correo |
| E. Mejoras | QR que cambia, unir cuentas duplicadas y corregir check-ins | Lo aprendido en el primer evento |

**No usarla en un evento real antes de la fase B.** Hoy solo entra quien está en la red Tailscale.

### Antes de publicarla en Amplify

- [x] Base en PostgreSQL y fotos en S3.
- [x] Paquete de Amplify compilado y probado en este servidor.
- [ ] Desplegar en la cuenta real y repetir el recorrido.
- [ ] Revisar allí el límite de intentos por IP.
- [ ] Verificar los correos al registrarse.

## Decisiones tomadas

- Por ahora, solo dentro de Tailscale.
- Varias comunidades (User Groups y Student Builder Groups), empezando por Bolivia.
- Dos contadores: experiencia y saldo.
- Retos desde casa, con pocos puntos.
- Muro con los retos cumplidos.
- Uso de la marca AWS.

## Decisiones pendientes

- Nombre definitivo.
- Si el saldo caduca. Hoy no caduca.
- Reglas para menores de edad, si asisten.
- Ley de datos de Bolivia: revisar el aviso de privacidad.

## Riesgos

- **Se acumulan envíos sin revisar.** Dos o tres retos con foto por evento y una persona encargada.
- **Siempre ganan los mismos.** Hay ranking por evento y el anual vuelve a cero cada enero.
- **Una lista de Meetup no trae correos.** Habrá que relacionar a cada persona con su cuenta de otra forma.
