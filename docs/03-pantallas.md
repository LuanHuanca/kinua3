# 3. Pantallas

Todo se diseña primero para el teléfono. El panel también funciona en computadora.

## Asistente

| Pantalla | Qué muestra |
|---|---|
| Inicio | Evento de hoy, próximo paso, puntos y retos abiertos |
| Mi QR | Código para la puerta y campo para escribir el de una charla |
| Retos | Desde casa y en el evento; abiertos y los míos |
| Eventos | Próximos y pasados, con su agenda |
| Muro | Retos cumplidos de la comunidad y envío de fotos |
| Ranking | Podio y lista del año, del mes, por comunidad y por evento |
| Swag | Artículos, saldo por comunidad y movimientos |
| Perfil | Pasaporte, badges y eventos |
| Tarjeta | Imagen con un logro propio, para compartir o descargar |

El menú inferior tiene cinco botones: Inicio, Eventos, Retos, Muro y Perfil. **Mi QR** es un botón flotante, siempre a mano.

Los QR son enlaces: se leen con la **cámara normal del teléfono**, sin escáner propio ni permisos.

## Perfil

Une la idea del pasaporte del Community Day Kit con las tarjetas de nombre del kit de marca. De arriba abajo:

1. Foto, nombre, ocupación y nivel.
2. Tres cifras: eventos, XP del año y badges.
3. Enlaces: Builder Center, LinkedIn, GitHub y otros.
4. Badges: los ganados en color y los pendientes en gris, con la condición para lograrlos.
5. Sellos: uno por cada evento asistido.

Mejoras respecto al kit:

- Se edita con la cuenta propia, no con un PIN de 4 números.
- Los textos secundarios tendrán más contraste. En la captura del kit, varios casi no se leen.
- La persona elige si su perfil es público. Al inicio es **privado**.

## Voluntario

- **Puerta:** escanea, ve foto y nombre, y recibe un aviso claro: *listo*, *ya había entrado* o *no existe*. También puede buscar por nombre.
- **Swag:** escanea, elige artículo y confirma.

## Organizador

- **Eventos:** datos, charlas, QR para proyectar y equipo.
- **Sorteo:** elige al azar entre quienes hicieron check-in; se abre desde el evento y se proyecta.
- **Retos:** crear, abrir y cerrar.
- **Revisión:** fotos pendientes, una por una, con aprobar o rechazar.
- **Badges y swag:** catálogo y entregas.
- **Personas:** ficha con su historial, badges manuales y ajuste de puntos.
- **Comunidades:** equipo y roles.
- **Reporte anual:** ver abajo.

## Reporte anual

Responde a estas preguntas y se descarga en CSV, que se abre con Excel:

- ¿Quiénes asistieron este año y a cuántos eventos?
- ¿Quiénes son los más participativos? Por XP y por asistencia, en listas separadas.
- ¿Cuántos son nuevos y cuántos vuelven?
- ¿Quién venía seguido y dejó de venir?

La nota y el público de cada charla se ven en la página de su evento.

## Estilo visual

Sigue el kit de marca de AWS: ver [Privacidad y marca](05-privacidad-y-marca.md). Colores y glifos están en `src/lib/tema.ts`; el resto, en `src/app/globals.css`. Texto de 12 px como mínimo y botones de 44 px.
