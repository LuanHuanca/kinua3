/** Cada elemento es una migración. Las ya publicadas no se editan: se añade otra al final. */
export const MIGRACIONES: string[] = [
  `
CREATE TABLE comunidades (
  id INTEGER PRIMARY KEY,
  nombre TEXT NOT NULL UNIQUE,
  tipo TEXT NOT NULL CHECK (tipo IN ('user_group','student_group')),
  ciudad TEXT NOT NULL,
  pais TEXT NOT NULL DEFAULT 'Bolivia',
  zona TEXT NOT NULL DEFAULT 'America/La_Paz',
  ejemplo INTEGER NOT NULL DEFAULT 0
) STRICT;

CREATE TABLE personas (
  id INTEGER PRIMARY KEY,
  correo TEXT NOT NULL UNIQUE,
  nombre TEXT NOT NULL,
  clave TEXT,
  ocupacion TEXT NOT NULL DEFAULT '',
  enlaces TEXT NOT NULL DEFAULT '{}',
  foto TEXT,
  slug TEXT NOT NULL UNIQUE,
  qr TEXT NOT NULL UNIQUE,
  es_admin INTEGER NOT NULL DEFAULT 0,
  publico INTEGER NOT NULL DEFAULT 0,
  en_ranking INTEGER NOT NULL DEFAULT 0,
  alias TEXT NOT NULL DEFAULT '',
  ejemplo INTEGER NOT NULL DEFAULT 0,
  creado_en TEXT NOT NULL
) STRICT;

CREATE TABLE membresias (
  persona_id INTEGER NOT NULL REFERENCES personas ON DELETE CASCADE,
  comunidad_id INTEGER NOT NULL REFERENCES comunidades ON DELETE CASCADE,
  rol TEXT NOT NULL CHECK (rol IN ('organizador','voluntario')),
  PRIMARY KEY (persona_id, comunidad_id)
) STRICT;

CREATE TABLE sesiones (
  hash TEXT PRIMARY KEY,
  persona_id INTEGER NOT NULL REFERENCES personas ON DELETE CASCADE,
  vence INTEGER NOT NULL
) STRICT;

CREATE TABLE accesos (
  hash TEXT PRIMARY KEY,
  persona_id INTEGER NOT NULL REFERENCES personas ON DELETE CASCADE,
  vence INTEGER NOT NULL
) STRICT;

CREATE TABLE intentos (clave TEXT NOT NULL, en INTEGER NOT NULL) STRICT;
CREATE INDEX intentos_clave ON intentos (clave, en);

CREATE TABLE eventos (
  id INTEGER PRIMARY KEY,
  comunidad_id INTEGER NOT NULL REFERENCES comunidades ON DELETE CASCADE,
  titulo TEXT NOT NULL,
  descripcion TEXT NOT NULL DEFAULT '',
  lugar TEXT NOT NULL DEFAULT '',
  enlace TEXT NOT NULL DEFAULT '',
  inicio TEXT NOT NULL,
  fin TEXT NOT NULL,
  color TEXT NOT NULL DEFAULT 'naranja',
  publicado INTEGER NOT NULL DEFAULT 0
) STRICT;

CREATE TABLE charlas (
  id INTEGER PRIMARY KEY,
  evento_id INTEGER NOT NULL REFERENCES eventos ON DELETE CASCADE,
  titulo TEXT NOT NULL,
  ponente TEXT NOT NULL DEFAULT '',
  inicio TEXT NOT NULL,
  fin TEXT NOT NULL,
  qr TEXT NOT NULL UNIQUE
) STRICT;

CREATE TABLE participaciones (
  persona_id INTEGER NOT NULL REFERENCES personas ON DELETE CASCADE,
  evento_id INTEGER NOT NULL REFERENCES eventos ON DELETE CASCADE,
  papel TEXT NOT NULL DEFAULT 'asistente' CHECK (papel IN ('asistente','voluntario','speaker')),
  checkin_en TEXT NOT NULL,
  registrado_por INTEGER REFERENCES personas ON DELETE SET NULL,
  PRIMARY KEY (persona_id, evento_id)
) STRICT;

CREATE TABLE asistencias_charla (
  persona_id INTEGER NOT NULL REFERENCES personas ON DELETE CASCADE,
  charla_id INTEGER NOT NULL REFERENCES charlas ON DELETE CASCADE,
  en TEXT NOT NULL,
  PRIMARY KEY (persona_id, charla_id)
) STRICT;

CREATE TABLE evaluaciones (
  persona_id INTEGER NOT NULL REFERENCES personas ON DELETE CASCADE,
  charla_id INTEGER NOT NULL REFERENCES charlas ON DELETE CASCADE,
  nota INTEGER NOT NULL CHECK (nota BETWEEN 1 AND 5),
  comentario TEXT NOT NULL DEFAULT '',
  en TEXT NOT NULL,
  PRIMARY KEY (persona_id, charla_id)
) STRICT;

CREATE TABLE retos (
  id INTEGER PRIMARY KEY,
  comunidad_id INTEGER NOT NULL REFERENCES comunidades ON DELETE CASCADE,
  evento_id INTEGER REFERENCES eventos ON DELETE CASCADE,
  titulo TEXT NOT NULL,
  descripcion TEXT NOT NULL,
  tipo TEXT NOT NULL CHECK (tipo IN ('foto','enlace','codigo','pregunta')),
  respuesta TEXT NOT NULL DEFAULT '',
  puntos INTEGER NOT NULL CHECK (puntos BETWEEN 1 AND 50),
  momento TEXT NOT NULL CHECK (momento IN ('evento','fuera')),
  abre TEXT NOT NULL,
  cierra TEXT NOT NULL
) STRICT;

CREATE TABLE envios (
  id INTEGER PRIMARY KEY,
  persona_id INTEGER NOT NULL REFERENCES personas ON DELETE CASCADE,
  reto_id INTEGER NOT NULL REFERENCES retos ON DELETE CASCADE,
  texto TEXT NOT NULL DEFAULT '',
  enlace TEXT NOT NULL DEFAULT '',
  foto TEXT,
  foto_hash TEXT,
  compartir INTEGER NOT NULL DEFAULT 0,
  estado TEXT NOT NULL CHECK (estado IN ('pendiente','aprobado','rechazado')),
  motivo TEXT NOT NULL DEFAULT '',
  revisor_id INTEGER REFERENCES personas ON DELETE SET NULL,
  creado_en TEXT NOT NULL,
  revisado_en TEXT,
  UNIQUE (persona_id, reto_id)
) STRICT;
CREATE INDEX envios_estado ON envios (estado, revisado_en);

CREATE TABLE aplausos (
  persona_id INTEGER NOT NULL REFERENCES personas ON DELETE CASCADE,
  envio_id INTEGER NOT NULL REFERENCES envios ON DELETE CASCADE,
  PRIMARY KEY (persona_id, envio_id)
) STRICT;

CREATE TABLE movimientos (
  id INTEGER PRIMARY KEY,
  persona_id INTEGER NOT NULL REFERENCES personas ON DELETE CASCADE,
  comunidad_id INTEGER NOT NULL REFERENCES comunidades ON DELETE CASCADE,
  evento_id INTEGER REFERENCES eventos ON DELETE SET NULL,
  accion TEXT NOT NULL,
  referencia TEXT NOT NULL,
  xp INTEGER NOT NULL,
  saldo INTEGER NOT NULL,
  motivo TEXT NOT NULL,
  dia TEXT NOT NULL,
  creado_por INTEGER REFERENCES personas ON DELETE SET NULL,
  creado_en TEXT NOT NULL,
  UNIQUE (persona_id, accion, referencia)
) STRICT;
CREATE INDEX movimientos_dia ON movimientos (dia, persona_id);

CREATE TABLE badges (
  id INTEGER PRIMARY KEY,
  clave TEXT NOT NULL UNIQUE,
  nombre TEXT NOT NULL,
  descripcion TEXT NOT NULL,
  icono TEXT NOT NULL,
  color TEXT NOT NULL,
  comunidad_id INTEGER REFERENCES comunidades ON DELETE CASCADE,
  orden INTEGER NOT NULL DEFAULT 100
) STRICT;

CREATE TABLE badges_persona (
  persona_id INTEGER NOT NULL REFERENCES personas ON DELETE CASCADE,
  badge_id INTEGER NOT NULL REFERENCES badges ON DELETE CASCADE,
  dado_por INTEGER REFERENCES personas ON DELETE SET NULL,
  en TEXT NOT NULL,
  PRIMARY KEY (persona_id, badge_id)
) STRICT;

CREATE TABLE articulos (
  id INTEGER PRIMARY KEY,
  comunidad_id INTEGER NOT NULL REFERENCES comunidades ON DELETE CASCADE,
  nombre TEXT NOT NULL,
  costo INTEGER NOT NULL CHECK (costo > 0),
  existencias INTEGER NOT NULL CHECK (existencias >= 0)
) STRICT;

CREATE TABLE canjes (
  id INTEGER PRIMARY KEY,
  persona_id INTEGER NOT NULL REFERENCES personas ON DELETE CASCADE,
  articulo_id INTEGER NOT NULL REFERENCES articulos ON DELETE CASCADE,
  costo INTEGER NOT NULL,
  entregado_por INTEGER REFERENCES personas ON DELETE SET NULL,
  en TEXT NOT NULL
) STRICT;

CREATE TABLE auditoria (
  id INTEGER PRIMARY KEY,
  persona_id INTEGER REFERENCES personas ON DELETE SET NULL,
  accion TEXT NOT NULL,
  detalle TEXT NOT NULL,
  en TEXT NOT NULL
) STRICT;

INSERT INTO badges (clave, nombre, descripcion, icono, color, orden) VALUES
  ('primera-vez','Primera vez','Hiciste tu primer check-in','cohete','naranja',1),
  ('constante','Constante','Asististe a 3 eventos seguidos de una comunidad','fuego','coral',2),
  ('cinco-eventos','Cinco eventos','Asististe a 5 eventos','estrella','platano',3),
  ('diez-eventos','Diez eventos','Asististe a 10 eventos','trofeo','platano',4),
  ('explorador','Explorador','Visitaste eventos de 2 comunidades','mapa','cielo',5),
  ('buen-oido','Buen oído','Evaluaste 10 charlas','charla','lavanda',6),
  ('reportero','Reportero','Te aprobaron 5 fotos','camara','rosa',7),
  ('mas-alla','Más allá del evento','Completaste 3 retos fuera de un evento','rayo','lima',8),
  ('speaker','Speaker','Diste una charla','microfono','lavanda',9),
  ('manos-a-la-obra','Manos a la obra','Fuiste voluntario en un evento','corazon','menta',10);
`,
  // Marca de AWS_Master_Deck: cinco colores y doce glifos.
  `
UPDATE eventos SET color = CASE color WHEN 'lavanda' THEN 'morado' WHEN 'cielo' THEN 'azul' WHEN 'menta' THEN 'verde' WHEN 'lima' THEN 'verde' WHEN 'coral' THEN 'rosa' WHEN 'platano' THEN 'naranja' ELSE color END;
UPDATE badges SET
  color = CASE color WHEN 'lavanda' THEN 'morado' WHEN 'cielo' THEN 'azul' WHEN 'menta' THEN 'verde' WHEN 'lima' THEN 'verde' WHEN 'coral' THEN 'rosa' WHEN 'platano' THEN 'naranja' ELSE color END,
  icono = CASE icono WHEN 'cohete' THEN 'c1' WHEN 'fuego' THEN 'a1' WHEN 'estrella' THEN 'd1' WHEN 'trofeo' THEN 'd3' WHEN 'mapa' THEN 'c2' WHEN 'charla' THEN 'b2' WHEN 'camara' THEN 'a3' WHEN 'rayo' THEN 'd2' WHEN 'microfono' THEN 'b1' WHEN 'corazon' THEN 'c3' WHEN 'nube' THEN 'a2' ELSE 'b3' END;
`,
  // Borrado lógico y badges por tiempo limitado.
  `
ALTER TABLE comunidades ADD COLUMN borrado_en TEXT;
ALTER TABLE eventos ADD COLUMN borrado_en TEXT;
ALTER TABLE charlas ADD COLUMN borrado_en TEXT;
ALTER TABLE retos ADD COLUMN borrado_en TEXT;
ALTER TABLE articulos ADD COLUMN borrado_en TEXT;
ALTER TABLE badges ADD COLUMN borrado_en TEXT;
ALTER TABLE badges ADD COLUMN hasta TEXT;
`,
  // Correo verificado con un código, entrada con Google y perfil completo.
  `
ALTER TABLE personas ADD COLUMN verificado INTEGER NOT NULL DEFAULT 0;
ALTER TABLE personas ADD COLUMN google TEXT;
ALTER TABLE personas ADD COLUMN ciudad TEXT NOT NULL DEFAULT '';
ALTER TABLE personas ADD COLUMN nacimiento TEXT;
CREATE UNIQUE INDEX personas_google ON personas (google);
UPDATE personas SET verificado = 1 WHERE es_admin = 1 OR ejemplo = 1;
CREATE TABLE codigos (
  hash TEXT PRIMARY KEY,
  correo TEXT NOT NULL,
  codigo TEXT NOT NULL,
  vence INTEGER NOT NULL,
  intentos INTEGER NOT NULL DEFAULT 0,
  confirmado INTEGER NOT NULL DEFAULT 0
) STRICT;
INSERT INTO badges (clave, nombre, descripcion, icono, color, orden) VALUES ('perfil-completo','Perfil completo','Completaste tu perfil','b3','azul',0);
`,
  // Dibujos de La Paz en los badges, el AWS User Group La Paz y sus eventos publicados en Meetup. El horario de cada charla es aproximado.
  `
UPDATE badges SET icono = CASE clave WHEN 'perfil-completo' THEN 'sombrero' WHEN 'primera-vez' THEN 'saltena' WHEN 'constante' THEN 'teleferico' WHEN 'cinco-eventos' THEN 'api' WHEN 'diez-eventos' THEN 'illimani' WHEN 'explorador' THEN 'bus' WHEN 'buen-oido' THEN 'zampona' WHEN 'reportero' THEN 'llama' WHEN 'mas-alla' THEN 'chakana' WHEN 'speaker' THEN 'charango' WHEN 'manos-a-la-obra' THEN 'marraqueta' ELSE icono END WHERE comunidad_id IS NULL;
INSERT INTO comunidades (nombre, tipo, ciudad) VALUES ('AWS User Group La Paz', 'user_group', 'La Paz') ON CONFLICT (nombre) DO NOTHING;
INSERT INTO eventos (comunidad_id, titulo, descripcion, lugar, enlace, inicio, fin, color, publicado) SELECT id, 'AWS DevOps Bootcamp - Sesión #2', 'Seis sesiones prácticas para llevar una aplicación de 0 a producción con AWS y cultura DevOps, en entornos reales. Con Yamil Urbina, Alex Flores y Sergio Guillen.', 'Squemas Cowork, Macario Pinilla 2588, La Paz', 'https://www.meetup.com/aws-user-group-la-paz/events/315290223/', '2026-06-20T09:00', '2026-06-20T12:00', 'azul', 1 FROM comunidades WHERE nombre = 'AWS User Group La Paz' AND NOT EXISTS (SELECT 1 FROM eventos WHERE enlace = 'https://www.meetup.com/aws-user-group-la-paz/events/315290223/');
INSERT INTO eventos (comunidad_id, titulo, descripcion, lugar, enlace, inicio, fin, color, publicado) SELECT id, 'AWS DevOps Bootcamp - Sesión #3', 'Seis sesiones prácticas para llevar una aplicación de 0 a producción con AWS y cultura DevOps, en entornos reales. Con Yamil Urbina, Alex Flores y Sergio Guillen.', 'Torre Azul, Av. 20 de Octubre 2665, La Paz', 'https://www.meetup.com/aws-user-group-la-paz/events/315290225/', '2026-06-27T09:00', '2026-06-27T12:00', 'azul', 1 FROM comunidades WHERE nombre = 'AWS User Group La Paz' AND NOT EXISTS (SELECT 1 FROM eventos WHERE enlace = 'https://www.meetup.com/aws-user-group-la-paz/events/315290225/');
INSERT INTO eventos (comunidad_id, titulo, descripcion, lugar, enlace, inicio, fin, color, publicado) SELECT id, 'AWS DevOps Bootcamp - Sesión #4', 'Seis sesiones prácticas para llevar una aplicación de 0 a producción con AWS y cultura DevOps, en entornos reales. Con Yamil Urbina, Alex Flores y Sergio Guillen.', 'Torre Azul, Av. 20 de Octubre 2665, La Paz', 'https://www.meetup.com/aws-user-group-la-paz/events/315290229/', '2026-07-04T09:00', '2026-07-04T12:00', 'azul', 1 FROM comunidades WHERE nombre = 'AWS User Group La Paz' AND NOT EXISTS (SELECT 1 FROM eventos WHERE enlace = 'https://www.meetup.com/aws-user-group-la-paz/events/315290229/');
INSERT INTO eventos (comunidad_id, titulo, descripcion, lugar, enlace, inicio, fin, color, publicado) SELECT id, 'AWS DevOps Bootcamp - Sesión #5', 'Seis sesiones prácticas para llevar una aplicación de 0 a producción con AWS y cultura DevOps, en entornos reales. Con Yamil Urbina, Alex Flores y Sergio Guillen.', 'Torre Azul, Av. 20 de Octubre 2665, La Paz', 'https://www.meetup.com/aws-user-group-la-paz/events/315290236/', '2026-07-11T09:00', '2026-07-11T12:00', 'azul', 1 FROM comunidades WHERE nombre = 'AWS User Group La Paz' AND NOT EXISTS (SELECT 1 FROM eventos WHERE enlace = 'https://www.meetup.com/aws-user-group-la-paz/events/315290236/');
INSERT INTO eventos (comunidad_id, titulo, descripcion, lugar, enlace, inicio, fin, color, publicado) SELECT id, 'AWS DevOps Bootcamp - Sesión #6', 'Seis sesiones prácticas para llevar una aplicación de 0 a producción con AWS y cultura DevOps, en entornos reales. Con Yamil Urbina, Alex Flores y Sergio Guillen.', 'Torre Azul, Av. 20 de Octubre 2665, La Paz', 'https://www.meetup.com/aws-user-group-la-paz/events/315290244/', '2026-07-18T09:00', '2026-07-18T12:00', 'azul', 1 FROM comunidades WHERE nombre = 'AWS User Group La Paz' AND NOT EXISTS (SELECT 1 FROM eventos WHERE enlace = 'https://www.meetup.com/aws-user-group-la-paz/events/315290244/');
INSERT INTO eventos (comunidad_id, titulo, descripcion, lugar, enlace, inicio, fin, color, publicado) SELECT id, 'DevOps en la Nube de AWS y GitHub Actions', 'Cómo conectar GitHub Actions con AWS para automatizar despliegues, asegurar los entornos y publicar código de forma más rápida y confiable.', 'Universidad Privada Domingo Savio, Miraflores, La Paz', 'https://www.meetup.com/aws-user-group-la-paz/events/316188061/', '2026-08-24T10:30', '2026-08-24T12:30', 'verde', 1 FROM comunidades WHERE nombre = 'AWS User Group La Paz' AND NOT EXISTS (SELECT 1 FROM eventos WHERE enlace = 'https://www.meetup.com/aws-user-group-la-paz/events/316188061/');
INSERT INTO eventos (comunidad_id, titulo, descripcion, lugar, enlace, inicio, fin, color, publicado) SELECT id, 'Road To Community Day Bolivia 2026 | Día 3', 'Contenedores, agentes de IA y orquestación de cargas de trabajo en AWS, rumbo al Community Day.', 'En línea', 'https://www.meetup.com/aws-user-group-la-paz/events/316248126/', '2026-08-25T19:00', '2026-08-25T21:00', 'morado', 1 FROM comunidades WHERE nombre = 'AWS User Group La Paz' AND NOT EXISTS (SELECT 1 FROM eventos WHERE enlace = 'https://www.meetup.com/aws-user-group-la-paz/events/316248126/');
INSERT INTO eventos (comunidad_id, titulo, descripcion, lugar, enlace, inicio, fin, color, publicado) SELECT id, 'AWS Community Day Bolivia 2026', 'Todos los AWS User Groups de Bolivia, juntos en Santa Cruz: charlas de IA, serverless, seguridad y arquitectura, y talleres prácticos.', 'Universidad Católica Boliviana San Pablo, Santa Cruz de la Sierra', 'https://www.meetup.com/aws-user-group-la-paz/events/316053059/', '2026-08-29T08:00', '2026-08-29T18:00', 'naranja', 1 FROM comunidades WHERE nombre = 'AWS User Group La Paz' AND NOT EXISTS (SELECT 1 FROM eventos WHERE enlace = 'https://www.meetup.com/aws-user-group-la-paz/events/316053059/');
INSERT INTO eventos (comunidad_id, titulo, descripcion, lugar, enlace, inicio, fin, color, publicado) SELECT id, 'Café con marraqueta en las nubes - Trick or beer edition!', 'Los eventos virtuales son flexibles, pero no se comparan con conocerse en persona, y mejor si es con un café con marraqueta.', 'Sangre y Madera Café, Calle Boyacá 3, Sopocachi, La Paz', 'https://www.meetup.com/aws-user-group-la-paz/events/317060565/', '2026-10-27T19:00', '2026-10-27T22:00', 'rosa', 1 FROM comunidades WHERE nombre = 'AWS User Group La Paz' AND NOT EXISTS (SELECT 1 FROM eventos WHERE enlace = 'https://www.meetup.com/aws-user-group-la-paz/events/317060565/');
INSERT INTO eventos (comunidad_id, titulo, descripcion, lugar, enlace, inicio, fin, color, publicado) SELECT id, 'Café con marraqueta en las nubes - Christmas Edition', 'El último deploy del año: conocimiento, experiencias y un buen café acompañado de panetón.', 'Torre Azul, Av. 20 de Octubre 2665, La Paz', 'https://www.meetup.com/aws-user-group-la-paz/events/317893739/', '2026-12-22T19:00', '2026-12-22T22:00', 'verde', 1 FROM comunidades WHERE nombre = 'AWS User Group La Paz' AND NOT EXISTS (SELECT 1 FROM eventos WHERE enlace = 'https://www.meetup.com/aws-user-group-la-paz/events/317893739/');
INSERT INTO charlas (evento_id, titulo, ponente, inicio, fin, qr) SELECT id, 'DevOps en la nube de AWS y GitHub Actions', 'Yamil Urbina', '2026-08-24T10:30', '2026-08-24T12:30', '9F2Z58' FROM eventos WHERE enlace = 'https://www.meetup.com/aws-user-group-la-paz/events/316188061/' AND comunidad_id = (SELECT id FROM comunidades WHERE nombre = 'AWS User Group La Paz');
INSERT INTO charlas (evento_id, titulo, ponente, inicio, fin, qr) SELECT id, 'Agentes de IA en Amazon EKS: del diseño a la consola con Auto Mode y Strands', 'Manuela Andrea Ballén', '2026-08-25T19:00', '2026-08-25T20:00', 'MU26UG' FROM eventos WHERE enlace = 'https://www.meetup.com/aws-user-group-la-paz/events/316248126/' AND comunidad_id = (SELECT id FROM comunidades WHERE nombre = 'AWS User Group La Paz');
INSERT INTO charlas (evento_id, titulo, ponente, inicio, fin, qr) SELECT id, 'Orquestar cargas de trabajo en AWS con Nomad', 'Samuel Palacios', '2026-08-25T20:00', '2026-08-25T21:00', 'UAHMJR' FROM eventos WHERE enlace = 'https://www.meetup.com/aws-user-group-la-paz/events/316248126/' AND comunidad_id = (SELECT id FROM comunidades WHERE nombre = 'AWS User Group La Paz');
INSERT INTO charlas (evento_id, titulo, ponente, inicio, fin, qr) SELECT id, 'Spec Driven Development con Kiro', 'Rodolfo Cantuta', '2026-10-27T19:00', '2026-10-27T20:00', '7NJAZX' FROM eventos WHERE enlace = 'https://www.meetup.com/aws-user-group-la-paz/events/317060565/' AND comunidad_id = (SELECT id FROM comunidades WHERE nombre = 'AWS User Group La Paz');
INSERT INTO charlas (evento_id, titulo, ponente, inicio, fin, qr) SELECT id, 'Aprende a proteger tu cluster EKS... atacándolo!', 'Sergio Guillen', '2026-10-27T20:00', '2026-10-27T21:00', 'MHHFV2' FROM eventos WHERE enlace = 'https://www.meetup.com/aws-user-group-la-paz/events/317060565/' AND comunidad_id = (SELECT id FROM comunidades WHERE nombre = 'AWS User Group La Paz');
INSERT INTO charlas (evento_id, titulo, ponente, inicio, fin, qr) SELECT id, 'Fue sin querer, queriendo. El arte de romper producción', 'Hardy Beltran', '2026-10-27T21:00', '2026-10-27T22:00', 'GK9Y29' FROM eventos WHERE enlace = 'https://www.meetup.com/aws-user-group-la-paz/events/317060565/' AND comunidad_id = (SELECT id FROM comunidades WHERE nombre = 'AWS User Group La Paz');
INSERT INTO charlas (evento_id, titulo, ponente, inicio, fin, qr) SELECT id, 'Orca: orquestación de agentes', 'Moisés Silva', '2026-12-22T19:00', '2026-12-22T20:30', 'QXZQAP' FROM eventos WHERE enlace = 'https://www.meetup.com/aws-user-group-la-paz/events/317893739/' AND comunidad_id = (SELECT id FROM comunidades WHERE nombre = 'AWS User Group La Paz');
INSERT INTO charlas (evento_id, titulo, ponente, inicio, fin, qr) SELECT id, 'AWS Architecture Challenge: el desafío de las cartas', 'Juan Jose Miranda', '2026-12-22T20:30', '2026-12-22T22:00', 'T5MRC8' FROM eventos WHERE enlace = 'https://www.meetup.com/aws-user-group-la-paz/events/317893739/' AND comunidad_id = (SELECT id FROM comunidades WHERE nombre = 'AWS User Group La Paz');
`,
  // Cada artículo de swag puede llevar una foto.
  `
ALTER TABLE articulos ADD COLUMN foto TEXT;
`,
  // Quién ganó cada sorteo de un evento. Nadie gana dos veces en el mismo.
  `
CREATE TABLE sorteos (
  id INTEGER PRIMARY KEY,
  evento_id INTEGER NOT NULL REFERENCES eventos ON DELETE CASCADE,
  persona_id INTEGER NOT NULL REFERENCES personas ON DELETE CASCADE,
  premio TEXT NOT NULL,
  ausente INTEGER NOT NULL DEFAULT 0,
  hecho_por INTEGER REFERENCES personas ON DELETE SET NULL,
  en TEXT NOT NULL,
  UNIQUE (evento_id, persona_id)
) STRICT;
`,
  // Para que el muro, las fotos y el ranking de un evento no recorran tablas enteras.
  `
CREATE INDEX aplausos_envio ON aplausos (envio_id);
CREATE INDEX envios_reto ON envios (reto_id);
CREATE INDEX envios_foto ON envios (foto);
CREATE INDEX movimientos_evento ON movimientos (evento_id);
`,
];
