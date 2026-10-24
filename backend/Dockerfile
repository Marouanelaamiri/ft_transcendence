FROM node:20-alpine
WORKDIR /app

# Installs OpenSSL during the Docker build, prisma error
# RUN apk add --no-cache openssl
# handle some error
RUN apk add --no-cache openssl python3 make g++ 

# 1. Copy shared types FIRST so the backend can see them during build
COPY shared/ ./shared/

# 2. Copy the backend package.json specifically
COPY backend/package*.json ./
RUN npm install

# 3. Copy the rest of the backend code
COPY backend/ ./

RUN npx prisma generate

#CMD ["npm", "run", "start:dev"]

CMD ["sh", "-c", "npx prisma migrate deploy && npm run start:dev"]