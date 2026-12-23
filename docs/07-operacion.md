# 7. Operación

## Acceso: solo por Tailscale

**Decisión (23 de diciembre de 2026):** no se abren puertos en EC2. La web escucha solo en la dirección de Tailscale del servidor (`ESCUCHA` en `.env`). Para entrar hay que estar en la red.

### Dirección HTTPS

Falta activarla. En el servidor, con una cuenta que tenga `sudo`:

```bash
sudo tailscale serve --bg --https=3443 http://127.0.0.1:3000
```

Después, en `.env`, poner `ESCUCHA=127.0.0.1` y `URL_PUBLICA=https://NOMBRE.ts.net:3443`, y reiniciar la web.

### Asistentes sin Tailscale

En un evento real, los asistentes no tendrán Tailscale. *Tailscale Funnel* la publica con HTTPS sin abrir puertos en EC2, pero solo admite 443, 8443 y 10000, y los tres están ocupados. Hay que decidir cuál liberar.

## Cuentas de prueba

`npm run prueba` crea un asistente, un voluntario y un organizador, con claves nuevas cada vez, y deja un evento abierto 7 días. Se borran junto con los datos de ejemplo.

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
npm run copia
```

Crea `datos/copia-FECHA.db`. Guarda ese archivo y `datos/fotos` fuera del servidor.

## Antes del primer evento real

1. HTTPS y una forma de entrar sin Tailscale.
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
