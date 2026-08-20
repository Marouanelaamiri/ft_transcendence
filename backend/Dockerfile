FROM node:18-alpine

WORKDIR /app

# Copy dependency files first
COPY package*.json ./

# Install dependencies
RUN npm install

# Copy all the backend code
COPY . .

# Run the build command to generate the /dist folder
RUN npm run build

# Start the server
CMD ["npm", "run", "start:dev"]