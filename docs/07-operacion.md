# 7. Operación

## Publicarla

La web escucha en el puerto `3000`. Para que se vea sin Tailscale, hay que abrirlo en la consola de AWS:

1. EC2 → Instancias → esta instancia → pestaña **Seguridad**.
2. Entra al grupo de seguridad → **Editar reglas de entrada**.
3. Agrega: tipo *TCP personalizado*, puerto `3000`, origen `0.0.0.0/0`.

No abras otros puertos. Si la instancia no tiene una IP elástica, su dirección cambia al detenerla: hay que actualizar `URL_PUBLICA` en `.env` y reiniciar, porque los QR la usan.

## Arranque automático

Sin esto, la web no vuelve sola si se reinicia el servidor. En el servidor, con una cuenta que tenga `sudo`:

```bash
pkill -u agent -f scripts/iniciar.mjs
sudo cp /srv/proyectos/kinua3/deploy/kinua.service /etc/systemd/system/
sudo systemctl enable --now kinua
```

## Actualizarla

```bash
npm ci --ignore-scripts && npm run check && npm run build && npm run e2e
sudo systemctl restart kinua
```

## Copia de seguridad

Todo está en `datos/`: la base y las fotos. Contiene datos personales y git la ignora. Copia segura con la web encendida, en la carpeta del proyecto:

```bash
node -e 'new (require("node:sqlite").DatabaseSync)("datos/kinua.db").exec("VACUUM INTO \"datos/copia.db\"")'
```

Guarda `copia.db` y `datos/fotos` fuera del servidor. Borra la copia anterior antes de repetir.

## Antes del primer evento real

1. Dominio y HTTPS.
2. Equipo → Comunidades → **Borrar los datos de ejemplo**.
3. Crear la comunidad, dar roles y crear el evento con sus charlas.
4. Cargar swag y uno o dos retos.
5. Ensayo con dos teléfonos: uno del equipo y otro de asistente.

## El día del evento

- **Puerta:** Equipo → evento → *Abrir la puerta*. Quien llega por primera vez escanea el QR de registro.
- **Charlas:** *Proyectar QR* al empezar cada una. Vale desde 10 minutos antes hasta 15 después.
- **Speakers y voluntarios:** tras su check-in, asigna su papel en la lista de asistentes.
- **Swag:** escanea el QR de la persona y elige el artículo.
- **Sin internet:** anota nombres en papel. Después, un organizador los registra desde la puerta.
