FROM nginx:alpine

# Install OpenSSL for TLS certificate generation
RUN apk add --no-cache openssl

# Nginx configuration
COPY nginx.conf /etc/nginx/conf.d/default.conf

# Generate TLS certificate before Nginx starts
COPY 20-generate-certs.sh /docker-entrypoint.d/20-generate-certs.sh

RUN chmod +x /docker-entrypoint.d/20-generate-certs.sh

EXPOSE 80 443