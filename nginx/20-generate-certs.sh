
#!/bin/sh

set -eu

CERT_DIR="/etc/nginx/certs"

CERT="$CERT_DIR/fullchain.pem"
KEY="$CERT_DIR/privkey.pem"

mkdir -p "$CERT_DIR"

# Generate certificates only if they don't exist.
if [ ! -f "$CERT" ] || [ ! -f "$KEY" ]; then

    echo "[TLS] Generating self-signed certificate..."

    openssl req -x509 \
        -nodes \
        -days 365 \
        -newkey rsa:2048 \
        -keyout "$KEY" \
        -out "$CERT" \
        -subj "/CN=localhost" \
        -addext "subjectAltName=DNS:localhost,IP:127.0.0.1"

    chmod 600 "$KEY"

    echo "[TLS] Certificate generated successfully."

else
    echo "[TLS] Existing certificate found. Reusing it."
fi
