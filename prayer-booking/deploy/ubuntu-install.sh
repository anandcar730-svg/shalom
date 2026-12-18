#!/usr/bin/env bash
# Installs or updates the Shalom prayer booking app on Ubuntu 22.04 / 24.04 (also fine on Oracle Cloud Ubuntu images).
#
#   sudo bash deploy/ubuntu-install.sh pray.example.org you@example.org
#
# What it does (safe to run again for updates; it keeps your .env and the data folder):
#   1. installs Node.js 22, Nginx, Certbot  2. copies the app to /opt/prayer-booking  3. creates .env with random passwords
#   4. runs the app as a service (systemd)  5. puts Nginx in front  6. opens ports 80/443  7. gets a free HTTPS certificate
#
# Options:  --app-only          only copy the app, install packages and write .env (no Nginx/systemd/firewall)
#           --install-dir DIR   where to put the app (default /opt/prayer-booking)
set -euo pipefail

DOMAIN=""; EMAIL=""; APP_ONLY=0; DIR="/opt/prayer-booking"
while [ $# -gt 0 ]; do
  case "$1" in
    --app-only) APP_ONLY=1 ;;
    --install-dir) DIR="${2:?--install-dir needs a folder}"; shift ;;
    -h|--help) sed -n '2,14p' "$0"; exit 0 ;;
    -*) echo "Unknown option: $1" >&2; exit 1 ;;
    *) if [ -z "$DOMAIN" ]; then DOMAIN="$1"; elif [ -z "$EMAIL" ]; then EMAIL="$1"; fi ;;
  esac
  shift
done

SRC="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
say() { printf '\n\033[1;32m==> %s\033[0m\n' "$*"; }
warn() { printf '\033[1;33m!! %s\033[0m\n' "$*"; }

if [ "$APP_ONLY" -eq 0 ]; then
  [ "$(id -u)" -eq 0 ] || { echo "Run with sudo:  sudo bash deploy/ubuntu-install.sh your.domain.org you@example.org" >&2; exit 1; }
  [ -n "$DOMAIN" ] || { echo "Usage: sudo bash deploy/ubuntu-install.sh DOMAIN [EMAIL]   (DOMAIN = the address people will open, e.g. pray.example.org)" >&2; exit 1; }
  SERVICE_USER="prayer"
else
  SERVICE_USER="$(id -un)"
fi
node_ok() { command -v node >/dev/null 2>&1 && node -e 'const [a,b]=process.versions.node.split(".").map(Number);process.exit(a>22||(a===22&&b>=13)?0:1)'; }

if [ "$APP_ONLY" -eq 0 ]; then
  say "Installing system packages"
  export DEBIAN_FRONTEND=noninteractive
  apt-get update -y
  apt-get install -y curl ca-certificates rsync openssl nginx ufw certbot python3-certbot-nginx
fi

if ! node_ok; then
  [ "$APP_ONLY" -eq 0 ] || { echo "Node.js 22.13 or newer is required (found: $(node -v 2>/dev/null || echo none))." >&2; exit 1; }
  say "Installing Node.js 22"
  curl -fsSL https://deb.nodesource.com/setup_22.x | bash -
  apt-get install -y nodejs
fi
node_ok || { echo "Node.js 22.13+ is still missing: $(node -v)" >&2; exit 1; }
echo "Node $(node -v)"

say "Copying the app to $DIR"
mkdir -p "$DIR"
if [ "$(cd "$DIR" && pwd)" != "$SRC" ]; then
  if command -v rsync >/dev/null 2>&1; then
    rsync -a --delete --exclude node_modules --exclude data --exclude .env --exclude '*.zip' "$SRC"/ "$DIR"/
  else
    (cd "$SRC" && tar --exclude=node_modules --exclude=data --exclude=.env -cf - .) | (cd "$DIR" && tar -xf -)
  fi
fi
if [ "$APP_ONLY" -eq 0 ]; then
  id "$SERVICE_USER" >/dev/null 2>&1 || useradd --system --home "$DIR" --shell /usr/sbin/nologin "$SERVICE_USER"
  mkdir -p "$DIR/data"; chown -R "$SERVICE_USER":"$SERVICE_USER" "$DIR"
fi

say "Installing app packages"
if [ "$APP_ONLY" -eq 0 ]; then
  su -s /bin/bash "$SERVICE_USER" -c "cd '$DIR' && npm install --omit=dev --no-audit --no-fund"
else
  (cd "$DIR" && npm install --omit=dev --no-audit --no-fund)
fi

# ---------- .env (created once; never overwritten) ----------
NEW_ENV=0; ADMIN_PW=""; RECEPTION_PW=""; VERIFY_TOKEN=""
if [ ! -f "$DIR/.env" ]; then
  say "Creating $DIR/.env with random passwords"
  NEW_ENV=1
  rnd() { openssl rand -base64 24 | tr -dc 'A-Za-z0-9' | cut -c1-16; }
  ADMIN_PW="$(rnd)"; RECEPTION_PW="$(rnd)"; VERIFY_TOKEN="$(openssl rand -hex 16)"
  cp "$DIR/.env.example" "$DIR/.env"
  setenv() { if grep -q "^$1=" "$DIR/.env"; then sed -i "s|^$1=.*|$1=$2|" "$DIR/.env"; else echo "$1=$2" >> "$DIR/.env"; fi; }
  setenv ADMIN_PASSWORD "$ADMIN_PW"
  setenv RECEPTION_PASSWORD "$RECEPTION_PW"
  setenv META_VERIFY_TOKEN "$VERIFY_TOKEN"
  setenv SESSION_SECRET "$(openssl rand -hex 32)"
  if [ -n "$DOMAIN" ]; then setenv BASE_URL "https://$DOMAIN"; else setenv BASE_URL "http://localhost:3000"; fi
  chmod 600 "$DIR/.env"
  [ "$APP_ONLY" -eq 1 ] || chown "$SERVICE_USER":"$SERVICE_USER" "$DIR/.env"
else
  warn "$DIR/.env already exists, so it was kept as it is."
fi

if [ "$APP_ONLY" -eq 1 ]; then
  say "App installed in $DIR. Start it with:  cd $DIR && node server.js"
  [ "$NEW_ENV" -eq 0 ] || echo "Admin password: $ADMIN_PW   Reception password: $RECEPTION_PW"
  exit 0
fi

say "Setting up the service"
cat > /etc/systemd/system/prayer-booking.service <<EOF
[Unit]
Description=Shalom Church prayer booking
After=network.target

[Service]
Type=simple
User=$SERVICE_USER
WorkingDirectory=$DIR
EnvironmentFile=$DIR/.env
ExecStart=$(command -v node) server.js
Restart=on-failure
RestartSec=3
NoNewPrivileges=true
PrivateTmp=true

[Install]
WantedBy=multi-user.target
EOF
systemctl daemon-reload
systemctl enable prayer-booking >/dev/null
systemctl restart prayer-booking

say "Setting up Nginx for $DOMAIN"
cat > /etc/nginx/sites-available/prayer-booking <<EOF
server {
    listen 80;
    listen [::]:80;
    server_name $DOMAIN;
    client_max_body_size 1m;
    location / {
        proxy_pass http://127.0.0.1:3000;
        proxy_set_header Host \$host;
        proxy_set_header X-Real-IP \$remote_addr;
        proxy_set_header X-Forwarded-For \$proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto \$scheme;
    }
}
EOF
ln -sf /etc/nginx/sites-available/prayer-booking /etc/nginx/sites-enabled/prayer-booking
nginx -t
systemctl enable nginx >/dev/null; systemctl reload nginx 2>/dev/null || systemctl restart nginx

say "Opening the firewall (ports 80 and 443)"
# Oracle Cloud Ubuntu images block everything except SSH with iptables rules; add ours before the REJECT line.
if iptables -S INPUT 2>/dev/null | grep -q "REJECT"; then
  POS="$(iptables -L INPUT --line-numbers -n | awk '/REJECT/ {print $1; exit}')"
  for P in 80 443; do
    iptables -C INPUT -p tcp --dport "$P" -j ACCEPT 2>/dev/null || iptables -I INPUT "${POS:-1}" -p tcp --dport "$P" -j ACCEPT
  done
  command -v netfilter-persistent >/dev/null 2>&1 && netfilter-persistent save || warn "Install iptables-persistent to keep these rules after a reboot."
fi
if ufw status 2>/dev/null | grep -q "Status: active"; then ufw allow 80/tcp >/dev/null; ufw allow 443/tcp >/dev/null; fi

if [ -n "$EMAIL" ]; then
  say "Getting a free HTTPS certificate for $DOMAIN"
  certbot --nginx -d "$DOMAIN" -m "$EMAIL" --agree-tos --non-interactive --redirect \
    || warn "Certbot failed. Check that $DOMAIN points to this server's public IP and that ports 80/443 are open (also in the Oracle Cloud console), then run:  sudo certbot --nginx -d $DOMAIN"
else
  warn "No email given, so HTTPS was not set up. When the domain points to this server, run:  sudo certbot --nginx -d $DOMAIN"
fi

sleep 2
if systemctl is-active --quiet prayer-booking; then say "The app is running"; else warn "The app did not start. See:  sudo journalctl -u prayer-booking -n 50"; fi
cat <<EOF

  Booking page : https://$DOMAIN/
  Admin page   : https://$DOMAIN/admin.html
  Reception    : https://$DOMAIN/reception.html
EOF
if [ "$NEW_ENV" -eq 1 ]; then
  cat <<EOF

  Admin password     : $ADMIN_PW
  Reception password : $RECEPTION_PW
  (also saved in $DIR/.env. Write them down, then change them there if you like.)
  Webhook verify token (for Meta): $VERIFY_TOKEN
EOF
fi
cat <<EOF

  Next: add the WhatsApp settings in $DIR/.env (see WHATSAPP_TEMPLATES.md and DEPLOY.md), then:  sudo systemctl restart prayer-booking
  Logs : sudo journalctl -u prayer-booking -f
  Update later: upload the new zip, unzip it, and run this script again (your .env and data are kept).
  Back up the bookings: copy $DIR/data (the prayer.db file).
EOF
