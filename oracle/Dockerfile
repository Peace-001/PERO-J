# ─────────────────────────────────────────────────────────────────────────────
# PERO-J oracle daemon — multi-stage production image (issue #1360).
#
# The daemon polls expired markets, submits outcomes, finalizes uncontested
# ones and runs the council-inactivity and bond-escrow monitors. It is plain
# JavaScript plus a few TypeScript modules, which `tsx` (a production
# dependency) loads at runtime, so there is no separate compile step.
#
# Stage 1 (deps)    — install production-only node_modules.
# Stage 2 (runtime) — alpine runtime, non-root UID/GID 10001, production code only.
#
# Build:  docker build -t pero-j-oracle oracle/
# The daemon listens on ORACLE_HEALTH_PORT (default 9101): /health and /metrics.
# ─────────────────────────────────────────────────────────────────────────────

# ── Stage 1: production dependencies ────────────────────────────────────────
FROM node:20-alpine AS deps
WORKDIR /app
COPY package*.json ./
RUN npm ci --omit=dev && npm cache clean --force

# ── Stage 2: minimal non-root runtime ───────────────────────────────────────
FROM node:20-alpine AS runtime
# Fixed UID/GID so the Kubernetes securityContext can enforce non-root.
RUN addgroup -S -g 10001 appuser && adduser -S -G appuser -u 10001 appuser
WORKDIR /app
COPY --from=deps /app/node_modules ./node_modules
COPY package.json tsconfig.json ./
COPY src/ ./src/
USER 10001:10001
ENV NODE_ENV=production \
    ORACLE_HEALTH_PORT=9101
EXPOSE 9101
HEALTHCHECK --interval=30s --timeout=5s --start-period=20s --retries=3 \
  CMD node -e "fetch('http://127.0.0.1:'+(process.env.ORACLE_HEALTH_PORT||9101)+'/health').then(r=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))"
CMD ["node", "--import", "tsx", "src/daemon.js"]
