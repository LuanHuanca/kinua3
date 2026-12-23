#!/bin/bash
# Uso: sudo bash /srv/proyectos/kinua3/deploy/instalar.sh
# Deja Kinua como servicio, con HTTPS solo dentro de Tailscale, y la registra en el bot de Telegram.
# No abre puertos en EC2 ni activa Funnel.
set -euo pipefail
[ "$(id -u)" = 0 ] || { echo "Ejecútalo con sudo."; exit 1; }
RAIZ=/srv/proyectos/kinua3 PUERTO_TS=3443
[ -f "$RAIZ/.next/BUILD_ID" ] || { echo "Falta compilar: npm run build"; exit 1; }
HOST=$(tailscale status --json | python3 -I -c 'import json,sys; print(json.load(sys.stdin)["Self"]["DNSName"].rstrip("."))')
[[ "$HOST" == *.ts.net ]] || { echo "Tailscale no está conectado."; exit 1; }
URL="https://$HOST:$PUERTO_TS"

# 1. Configuración: la web escucha solo dentro del servidor
printf 'PUERTO=3000\nESCUCHA=127.0.0.1\nURL_PUBLICA=%s\nKINUA_DATOS=./datos\n' "$URL" | runuser -u agent -- tee "$RAIZ/.env" >/dev/null

# 2. Servicio: arranca con el servidor y vuelve si falla
pkill -u agent -f '^node scripts/iniciar.mjs' || true
install -m 644 "$RAIZ/deploy/kinua.service" /etc/systemd/system/kinua.service
systemctl daemon-reload
systemctl enable -q kinua
systemctl restart kinua

# 3. HTTPS dentro de la red privada
tailscale serve --bg --https=$PUERTO_TS http://127.0.0.1:3000 >/dev/null

# 4. Bot de Telegram: /proyectos la mostrará en un minuto
install -d /etc/lab/proyectos.d
install -m 644 "$RAIZ/deploy/kinua.json" /etc/lab/proyectos.d/kinua.json

for _ in $(seq 20); do curl -fs -o /dev/null http://127.0.0.1:3000/salud && break; sleep 1; done
curl -fsS -m 30 -o /dev/null "$URL/salud" || { echo "No responde $URL. Mira: journalctl -u kinua -n 30"; exit 1; }
if tailscale funnel status | grep -q ":$PUERTO_TS (Funnel on)"; then echo "AVISO: Kinua está abierta a internet."; exit 1; fi
echo "Listo, solo dentro de Tailscale: $URL"
