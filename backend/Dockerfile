FROM node:20-alpine
WORKDIR /app/backend

# Installs OpenSSL during the Docker build, prisma error
# RUN apk add --no-cache openssl
# handle some error
RUN apk add --no-cache openssl python3 make g++ 

# 2. Copy the backend package.json specifically
COPY backend/package*.json ./
RUN npm install

# 3. Copy the rest of the backend code
COPY backend/ ./
COPY shared/ ../shared/

RUN npx prisma generate

# CMD ["npm", "run", "start:dev"]

CMD ["sh", "-c", "npx prisma db push --skip-generate && npx prisma db seed && npm run start:dev"]