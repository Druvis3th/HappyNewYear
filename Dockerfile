# Stage 1: Build Vue 3 + Three.js production bundle
FROM node:22-alpine AS builder
WORKDIR /app
ARG NPM_REGISTRY=https://registry.npmjs.org/

COPY package.json package-lock.json* ./
RUN npm ci --registry=$NPM_REGISTRY

COPY index.html tsconfig.json vite.config.ts ./
COPY src ./src
RUN npm run build

# Stage 2: Minimal production runtime (Express + sql.js SQLite + static dist)
FROM node:22-alpine AS runner
WORKDIR /app
ARG NPM_REGISTRY=https://registry.npmjs.org/

ENV NODE_ENV=production
ENV PORT=3001
ENV DB_PATH=/app/data/blessings.sqlite
ENV TRUST_PROXY=1

COPY package.json package-lock.json* ./
RUN npm ci --omit=dev --registry=$NPM_REGISTRY && npm cache clean --force

COPY --from=builder /app/dist ./dist
COPY server ./server

RUN mkdir -p /app/data && chown -R node:node /app
USER node

EXPOSE 3001

HEALTHCHECK --interval=30s --timeout=5s --start-period=10s --retries=3 \
  CMD node -e "fetch('http://127.0.0.1:3001/api/health').then(r=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))"

CMD ["node", "server/index.mjs"]
