# syntax=docker/dockerfile:1
ARG NODE_VERSION=26
ARG PNPM_VERSION=12.23.0

# ---------- build ----------
FROM node:${NODE_VERSION}-alpine AS build
ARG PNPM_VERSION
RUN npm install -g pnpm@${PNPM_VERSION}
WORKDIR /repo

COPY . .
RUN --mount=type=cache,id=pnpm-store,target=/root/.local/share/pnpm/store \
  pnpm install --frozen-lockfile --filter bff...

RUN pnpm --filter bff... build
RUN pnpm --filter bff deploy --prod /prod/bff

# ---------- runtime ----------
FROM node:${NODE_VERSION}-alpine AS runtime
ENV NODE_ENV=production
WORKDIR /app

COPY --from=build --chown=node:node /prod/bff ./

USER node
EXPOSE 3333

HEALTHCHECK --interval=30s --timeout=3s --start-period=10s \
  CMD wget -qO- "http://127.0.0.1:${PORT:-3333}/health" || exit 1

CMD ["node", "dist/server.js"]