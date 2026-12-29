-- Primera cuenta de administración. Entra con un enlace de un solo uso que vence el 4 de enero de 2027:
-- aquí solo está su huella, que no sirve para entrar. Si el correo ya tenía cuenta, se anulan su contraseña
-- y sus sesiones, porque los correos no se verifican y pudo registrarlo otra persona.
INSERT INTO personas (correo, nombre, slug, qr, es_admin, creado_en)
VALUES ('luanhuancam@gmail.com', 'Luan Huanca', 'luan-huanca-' || substr(md5(random()::text), 1, 5), upper(substr(translate(md5(random()::text), '01', 'xy'), 1, 8)), 1,
  to_char(now() AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"'))
ON CONFLICT (correo) DO UPDATE SET es_admin = 1, clave = NULL;
DELETE FROM sesiones WHERE persona_id = (SELECT id FROM personas WHERE correo = 'luanhuancam@gmail.com');
DELETE FROM accesos WHERE persona_id = (SELECT id FROM personas WHERE correo = 'luanhuancam@gmail.com');
INSERT INTO accesos (hash, persona_id, vence) SELECT 'd8f19ee1ab507f7a96fab689181acdbda8345782a113651bf2c96e5b08e85626', id, 1799121540000 FROM personas WHERE correo = 'luanhuancam@gmail.com';
