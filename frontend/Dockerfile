# Inside frontend/Dockerfile
FROM node:18-alpine

WORKDIR /app

# Copy shared types FIRST
COPY shared/ ./shared/

# Copy frontend config and install
COPY frontend/package*.json ./frontend/
WORKDIR /app/frontend
RUN npm install

# Copy the rest of the frontend code
COPY frontend/ ./

CMD ["npm", "run", "dev"]