# 5. Privacidad y marca

Esto es una guía práctica, no asesoría legal. Falta revisar la ley de datos del país donde se use.

## Datos personales

- Se pide solo **correo y nombre**. Foto, ocupación, departamento, fecha de nacimiento y enlaces son opcionales.
- La fecha de nacimiento solo la ve la propia persona; el equipo tampoco la ve en el panel.
- De Google se recibe nombre, correo y un identificador. Documento y teléfono no se piden.
- El correo nunca es público.
- El perfil empieza privado. La persona decide si lo publica.
- En el ranking, cada persona elige entre su nombre, un alias o no aparecer. Al inicio **no aparece**; la web la invita a sumarse.
- Cada persona puede descargar sus datos y borrar su cuenta.
- Al borrar una cuenta se eliminan sus datos, fotos y puntos. Los totales de los reportes bajan.

El equipo sí ve la asistencia de todos en el reporte. El aviso de privacidad debe decirlo claramente al registrarse.

## Fotos

- Antes de subir, un aviso breve: *"Las personas que salen están de acuerdo"*.
- Compartir en el muro es una elección obligatoria y sin respuesta marcada.
- Cualquiera puede pedir que se quite una foto donde aparece.
- Una foto rechazada se borra al enviar otra o al borrar la cuenta. Falta el borrado automático a los 30 días.
- No hay reconocimiento facial.
- Si asisten menores de edad, hay que definir reglas antes de activar los retos con fotos.

## Marca AWS

**Decisión (23 de diciembre de 2026):** el proyecto usa la marca AWS. Quien dirige el proyecto confirma que se puede, porque lo impulsa un AWS User Group oficial y participan Student Builder Groups.

Esto es una confirmación del equipo. En el repositorio no hay un documento de AWS que lo respalde; conviene guardar aquí el correo o la guía del programa.

### Cómo la usamos

El kit es `AWS_Master_Deck.pptx` y las piezas de Builder Groups y Student Builder Groups, en `/srv/proyectos/marca`.

- Tema claro, oscuro o automático. Fondos neutros y esquinas suaves, por pedido del equipo (29 de diciembre de 2026); antes era negro con esquinas rectas.
- Cinco colores vivos, siempre como bloque con texto o dibujo negro encima.
- Los badges llevan dibujos propios de La Paz con el estilo de los glifos: salteña, teleférico, micro, Illimani, llama, chakana, charango, zampoña, bombín, marraqueta y api. Están en `src/lib/dibujos.ts`.
- Los doce glifos de la lámina 5 acompañan en los sellos y la portada.
- El perfil sigue la composición de las tarjetas de nombre.
- El logo va siempre con su franja de cuadros y sin cambios.
- Las letras del kit (Ember Modern) no venían incluidas. Se usa IBM Plex, libre y parecida.
- El kit llama **Builder Groups** a los User Groups. La web dice **AWS User Group La Paz**, el nombre actual del grupo.
- El nombre, el lugar y el enlace del grupo están solo en `src/lib/grupo.ts`: es la base para que otro grupo use la web. Falta sacar de ahí el logo, los colores y los dibujos.

### Para tener presente

Las [reglas públicas de marca](https://aws.amazon.com/trademark-guidelines/) son las generales y las fija AWS. Piden no poner "AWS" en el nombre del producto ni en el dominio. Un acuerdo del programa puede permitir más; hay que comprobarlo **antes de comprar un dominio**.

## Material de las referencias

- **Community Day Kit:** solo se tomaron ideas del pasaporte. Su licencia es MIT.
- **Kinua:** código abierto de un compañero de la comunidad, según el equipo; su README dice MIT. Solo se tomaron ideas, no código ni imágenes. Le ayudaría añadir el archivo `LICENSE` que falta en su repositorio.
