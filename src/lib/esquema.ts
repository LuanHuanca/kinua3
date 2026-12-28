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
];
