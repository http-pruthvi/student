FROM node:18-alpine

WORKDIR /app

# Copy package files
COPY package*.json ./
COPY apps/frontend/package*.json ./apps/frontend/
COPY packages/shared/package*.json ./packages/shared/

# Install dependencies
RUN npm ci

# Copy source code
COPY apps/frontend ./apps/frontend
COPY packages/shared ./packages/shared

# Build frontend
RUN npm run build --workspace=@cea/frontend

EXPOSE 3000

CMD ["npm", "run", "start", "--workspace=@cea/frontend"]