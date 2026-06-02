# 🌐 Deployment Guide

AI Schema Co-Pilot is designed as a standalone, production-ready, twelve-factor full-stack application. It can be compiled and run in any environment supporting standard containerization or Node.js runtimes.

---

## 🏗 Container Architecture & Ingress

This application runs behind a single-ingress port configuration mapping exclusively to **Port 3000**. All assets, static views, API routes, and Server-Sent Event (SSE) streams are proxied inside this single process.

### Dockerfile Blueprint
A standard Dockerfile for compiling and launching this container is outlined below:

```dockerfile
# Build phase
FROM node:20-alpine AS builder
WORKDIR /app
COPY package*.json ./
RUN npm ci
COPY . .
RUN npm run build

# Run phase
FROM node:20-alpine
WORKDIR /app
ENV NODE_ENV=production
ENV PORT=3000

COPY package*.json ./
RUN npm ci --only=production

COPY --from=builder /app/dist ./dist
COPY --from=builder /app/server.ts ./
COPY --from=builder /app/src ./src

EXPOSE 3000
CMD ["node", "dist/server.cjs"]
```

---

## ☁ Deploying to Google Cloud Run

To deploy this project to Google Cloud Run with the connected Postgres instance (Cloud SQL):

### 1. Build the Artifact Image
Build and upload your image to Google Artifact Registry:
```bash
gcloud builds submit --tag gcr.io/YOUR_PROJECT_ID/schema-copilot
```

### 2. Provision and Run the Container
```bash
gcloud run deploy schema-copilot \
  --image gcr.io/YOUR_PROJECT_ID/schema-copilot \
  --platform managed \
  --region us-central1 \
  --port 3000 \
  --add-cloudsql-instances YOUR_PROJECT_ID:us-central1:YOUR_DB_INSTANCE_NAME \
  --set-env-vars DATABASE_URL=postgresql://postgres:user_password@/schema_copilot?host=/cloudsql/YOUR_PROJECT_ID:us-central1:YOUR_DB_INSTANCE_NAME \
  --set-secrets GEMINI_API_KEY=GEMINI_API_KEY:latest \
  --allow-unauthenticated
```

---

## 🔒 Secret Management Safeguards

1. **Gemini API Key Protection**: The application is structured with a strict full-stack split. The `GEMINI_API_KEY` is never exposed or delivered to the browser.
2. **Environment Variables**: Never hardcode production database URLs or API keys into your source files. Always use trusted secret stores (e.g., Google Secrets Manager) and bind them as environment variable mounts.

---

## 🗄 Production Scaling & Pooling Requirements

1. **Database Connections**: Standard container setups should limit maximum connection counts to prevent exhaustion. If deploying behind load balancers with dynamic scaling (e.g., Cloud Run concurrency > 80), use **PgBouncer** or set appropriate connection limits on the database pool.
2. **SSE Streaming Restrictions**: If your hosting infrastructure utilizes heavy reverse proxies (e.g., Cloudflare, NGINX), ensure buffering is disabled or configure `X-Accel-Buffering: no` headers so that Server-Sent Events are not cached or delayed in transit.
