# 3. Pantallas

Todo se diseña primero para el teléfono. El panel también funciona en computadora.

## Asistente

| Pantalla | Qué muestra |
|---|---|
| Inicio | Evento de hoy, próximo paso, puntos y retos abiertos |
| Mi QR | Código para la puerta y campo para escribir el de una charla |
| Retos | Desde casa y en el evento; abiertos y los míos |
| Muro | Retos cumplidos de la comunidad |
| Ranking | Del año, por comunidad y por evento |
| Swag | Artículos, saldo por comunidad y movimientos |
| Perfil | Pasaporte, badges y eventos |

El menú inferior tiene cinco botones: Inicio, Retos, **Mi QR**, Muro y Perfil. El ranking comparte pestañas con el muro.

Los QR son enlaces: se leen con la **cámara normal del teléfono**, sin escáner propio ni permisos.

## Perfil

Se inspira en el pasaporte del kit: tarjeta oscura, foto redonda, nombre muy grande y sellos. De arriba abajo:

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
- ¿Qué charlas tuvieron mejor nota y más público?
- ¿Qué retos funcionaron?

## Estilo visual

- Fondo casi negro, texto claro y un color fuerte por evento.
- Títulos grandes y badges con forma de sello, con dibujos propios.
- Los colores están en `src/lib/tema.ts`, tomados del kit; la letra de los títulos también es la del kit.
- Texto de 12 px como mínimo, botones de 44 px y contraste legible.

Sobre el uso de la marca AWS: [Privacidad y marca](05-privacidad-y-marca.md).
