# 2. Puntos, badges y retos

Los puntos por asistir están en `src/lib/juego.ts`. Los de cada reto los elige el organizador.

## Dos contadores

- **Experiencia (XP):** todo lo ganado en el año. Nunca baja por canjear. Define el ranking y el nivel.
- **Saldo:** lo disponible para swag. Baja al canjear.

El saldo es **por comunidad**, porque cada una compra su swag. La XP es una sola.

Motivo de separarlos: con un solo contador, quien pide una polera cae en el ranking. Cada punto ganado suma en los dos.

## Cómo se ganan

| Acción | Puntos | Límite |
|---|---|---|
| Check-in en el evento | 50 | 1 por evento |
| Asistir a una charla | 20 | 1 por charla |
| Evaluar una charla | 10 | 1 por charla asistida |
| Reto en el evento | 1 a 30 | 60 por evento |
| Reto desde casa | 1 a 20 | 40 al mes |
| Ser voluntario | 80 | 1 por evento |
| Dar una charla | 100 | 1 por evento |

**Ejemplo:** una persona llega (50), asiste a 3 charlas (60), las evalúa (30) y hace retos hasta el límite (60). Total: **200 puntos**.

Desde casa se gana, pero poco: un mes entero de retos (40) vale menos que un check-in (50). Al llegar al límite, el reto se completa igual y cuenta para los badges.

## Niveles del año

| Nivel | XP | Equivale a |
|---|---|---|
| Semilla | 0 | Recién llegado |
| Brote | 200 | 1 evento completo |
| Planta | 600 | 3 eventos |
| Panoja | 1200 | 6 eventos |
| Cosecha | 2000 | 10 eventos |

En enero la XP y el ranking empiezan de cero. Los badges y el historial se conservan. Falta decidir si el saldo caduca.

## Badges

Un badge reconoce un logro. No se compra ni se pierde. Se puede retirar solo si se dio por error.

**Asistencia**
- *Primera vez*: primer check-in.
- *Constante*: 3 eventos seguidos de una comunidad.
- *Cinco eventos* y *Diez eventos*: asistencias acumuladas.
- *Explorador*: fue a eventos de 2 comunidades.
- *Sello del evento*: uno distinto por evento, para coleccionar.

**Participación**
- *Buen oído*: evaluó 10 charlas.
- *Reportero*: 5 fotos aprobadas.
- *Más allá del evento*: 3 retos desde casa completados.

**Comunidad**
- *Speaker*: dio una charla.
- *Manos a la obra*: fue voluntario.
- Los que cree cada comunidad, como *Top 10 del año*, se dan a mano.

Los automáticos se dan al cumplir la condición. El organizador también puede dar uno a mano, y queda registrado quién lo hizo.

## Retos

Cada reto tiene título, instrucciones, puntos, fecha de inicio y de cierre, y una forma de comprobarlo:

| Tipo | Cómo se comprueba | Ejemplo |
|---|---|---|
| Foto | La revisa el equipo | Foto con alguien que conociste hoy |
| Código | Automático | Código escondido en la última diapositiva |
| Pregunta | Automático | ¿Qué servicio usó la demo? |
| Enlace | Lo revisa el equipo | Tu artículo o tu repositorio |

### Ideas durante el evento

- Foto con una persona que no conocías, con su permiso.
- Foto de la diapositiva que más te sirvió.
- Foto creativa con el sticker del evento.
- Encuentra el código secreto.

### Ideas después del evento

- Repite la demo y sube una captura, sin claves ni datos de tu cuenta.
- Escribe qué aprendiste y comparte el enlace.
- Sube algo que construiste con lo visto en la charla.
- Responde el repaso de 3 preguntas.

Conviene cerrarlos **7 días después** del evento, para que el interés no se enfríe.

### Camino de una foto

1. La persona la sube y elige si se comparte en el muro.
2. Queda **en revisión**. Solo la ven esa persona y el equipo.
3. El equipo la aprueba o la rechaza con un motivo.
4. Si se aprueba, se suman los puntos. Si se rechaza, puede intentarlo otra vez antes del cierre.

Compartir **no cambia los puntos**.

## El muro

Muestra los retos cumplidos que sus autores quisieron compartir: foto, cómo lo hicieron y aplausos. Cada reto también enseña cómo lo resolvieron otras personas.

- Solo lo ven personas con cuenta.
- Los aplausos no dan puntos, para que no se pidan a cambio.
- Los retos de código o pregunta no salen, porque revelarían la respuesta.
- El autor o un organizador puede quitar una publicación cuando quiera.

## Swag

1. El organizador carga artículos con costo y cantidad.
2. La persona muestra su QR en la mesa.
3. El voluntario elige el artículo y confirma.
4. El sistema descuenta saldo y existencias a la vez. Si falta alguno, no hace nada.

Se entrega en persona. No hay envíos.

## Contra las trampas

- **QR de charla compartido por chat:** solo sirve a quien hizo check-in y durante la charla. Mejora posterior: un QR en pantalla que cambia cada minuto.
- **Check-in de alguien ausente:** en la puerta escanea el equipo, no el asistente.
- **Cobrar dos veces:** la base de datos impide repetir la misma acción.
- **Foto repetida:** se avisa al revisor si el archivo es idéntico a otro.
- **Probar códigos al azar:** se bloquea tras varios intentos fallidos.
- **Puntos dados a mano:** solo el organizador, con motivo y registro.

El equipo organizador no aparece en el ranking.
