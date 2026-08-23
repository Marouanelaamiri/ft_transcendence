FROM node:20-alpine
WORKDIR /app
# Installs OpenSSL during the Docker build , prisma error
RUN apk add --no-cache openssl
COPY package*.json ./
RUN npm install
COPY . .
RUN npx prisma generate
CMD ["npm", "run", "start:dev"]