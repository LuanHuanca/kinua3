# 7. Operación en un servidor propio

Para la nube, ver [8. Amplify](08-amplify.md).

## Acceso: solo por Tailscale

**Decisión (23 de diciembre de 2026):** todo queda dentro de la red privada. No se abren puertos en EC2 ni se usa Funnel mientras sea una prueba.

En el servidor, con una cuenta que tenga `sudo` (por ejemplo `ssm-user`):

```bash
sudo bash /srv/proyectos/kinua3/deploy/instalar.sh
```

El instalador deja lista la dirección HTTPS en el puerto 3443 de Tailscale, el arranque automático y el registro en el bot de Telegram. Se puede repetir sin problema.

## Telegram

El servicio `lab-proyectos` lee `/etc/lab/proyectos.d`. Con `kinua.json` ahí, el bot muestra Kinua en `/proyectos` y puede encenderla o apagarla. Mientras alguien usa la web, `datos/uso` evita que el servidor se apague solo.

## Cuentas de prueba

`npm run prueba` crea un asistente, un voluntario y un organizador, con claves nuevas cada vez, y deja un evento abierto 7 días. Se borran junto con los datos de ejemplo.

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

1. Publicarla para que entren sin Tailscale ([8. Amplify](08-amplify.md)).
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
