
#!/bin/sh

#the shebang. It tells Linux to execute the script using /bin/sh.
# -e: Stop the script if a command fails.
# -u: Stop the script if it uses an undefined variable.
set -eu

CERT_DIR="/etc/nginx/certs"

CERT="$CERT_DIR/fullchain.pem" #Contains the certificate that Nginx presents to the browser.
KEY="$CERT_DIR/privkey.pem" #Contains the private key used by Nginx during TLS operations.

mkdir -p "$CERT_DIR"

# Generate certificates only if they don't exist.
# -f: Checks whether a regular file exists.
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
