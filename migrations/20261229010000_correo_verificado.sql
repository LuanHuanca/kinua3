-- Correo verificado con un código, entrada con Google y perfil completo.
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
  vence BIGINT NOT NULL,
  intentos INTEGER NOT NULL DEFAULT 0,
  confirmado INTEGER NOT NULL DEFAULT 0
);
ALTER TABLE codigos ENABLE ROW LEVEL SECURITY;
INSERT INTO badges (clave, nombre, descripcion, icono, color, orden) VALUES ('perfil-completo','Perfil completo','Completaste tu perfil','b3','azul',0);
