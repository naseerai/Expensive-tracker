# ================================
# 1️⃣ Base image for dependencies
# ================================
FROM node:20-alpine AS deps

# Install libc for some Node packages
RUN apk add --no-cache libc6-compat

# Set working directory
WORKDIR /app

# Copy only package files to install dependencies
COPY package.json package-lock.json* pnpm-lock.yaml* yarn.lock* ./

# Install dependencies (support npm, pnpm, yarn)
RUN \
  if [ -f package-lock.json ]; then npm ci; \
  elif [ -f pnpm-lock.yaml ]; then npm install -g pnpm && pnpm i --frozen-lockfile; \
  elif [ -f yarn.lock ]; then yarn install --frozen-lockfile; \
  else npm i; fi


# ================================
# 2️⃣ Build the Next.js app
# ================================
FROM node:20-alpine AS builder

WORKDIR /app

COPY --from=deps /app/node_modules ./node_modules
COPY . .

# Build the app
RUN npm run build


# ================================
# 3️⃣ Final runtime image
# ================================
FROM node:20-alpine AS runner

WORKDIR /app

ENV NODE_ENV=production

# Copy only what's needed for runtime
COPY --from=builder /app/public ./public
COPY --from=builder /app/.next ./.next
COPY --from=builder /app/node_modules ./node_modules
COPY --from=builder /app/package.json ./package.json

# Expose Next.js default port
EXPOSE 3000

# Health check (optional)
HEALTHCHECK --interval=30s --timeout=10s --start-period=30s CMD wget --spider http://localhost:3000 || exit 1

# Start the Next.js server
CMD ["npm", "start"]
