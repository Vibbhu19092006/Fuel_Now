# Root Dockerfile for unified deployment
FROM node:18-alpine

WORKDIR /app

# Copy backend dependencies
COPY backend/package*.json ./backend/
RUN cd backend && npm install

# Copy all files (backend and frontend)
COPY . .

# Set working directory to backend to run the server
WORKDIR /app/backend

EXPOSE 5000

CMD ["npm", "start"]
