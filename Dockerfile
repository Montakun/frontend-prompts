# syntax=docker/dockerfile:1
# Montakun Prompts frontend: Next.js `output: "standalone"` served by node server.js.
# Build:  docker build -t montakun-frontend-prompts .
# Run:    docker run -p 3000:3000 -e BACKEND_URL=http://host.docker.internal:4000 montakun-frontend-prompts
# Whole stack (Postgres + backend + this): docker compose up --build (compose.yaml)
#
# Build-time vs run-time settings:
# - BACKEND_URL is read at run time (src/proxy.ts forwards /api/*, src/server/backend.ts calls it),
#   so one image works against any backend. Default http://backend:4000 = the compose service.
# - NEXT_PUBLIC_* and R2_PUBLIC_BASE_URL are inlined by `next build`: pass them as --build-arg.
#   They are public by design. Never pass a secret here: build args end up in the image history.

ARG NODE_IMAGE=node:24-alpine

# ---------- base: Node + pnpm (version pinned by package.json "packageManager") ----------
FROM ${NODE_IMAGE} AS base
ENV PNPM_HOME=/pnpm \
    COREPACK_ENABLE_DOWNLOAD_PROMPT=0 \
    HUSKY=0 \
    NEXT_TELEMETRY_DISABLED=1
ENV PATH=$PNPM_HOME:$PATH
RUN corepack enable
WORKDIR /app
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml .npmrc ./
RUN corepack install

# ---------- build: workspace deps, then next build → .next/standalone ----------
FROM base AS build
# Workspace manifests first, so the install layer is cached until a dependency changes.
COPY packages/config/package.json packages/config/
COPY packages/core/package.json packages/core/
COPY packages/ui/package.json packages/ui/
RUN --mount=type=cache,id=pnpm-store,target=/pnpm/store \
    pnpm install --frozen-lockfile
COPY . .
ARG NEXT_PUBLIC_SITE_URL=http://localhost:3000
ARG NEXT_PUBLIC_SUPABASE_URL=
ARG NEXT_PUBLIC_SUPABASE_ANON_KEY=
ARG NEXT_PUBLIC_POSTHOG_KEY=
ARG NEXT_PUBLIC_POSTHOG_HOST=
ARG R2_PUBLIC_BASE_URL=
ENV NEXT_PUBLIC_SITE_URL=$NEXT_PUBLIC_SITE_URL \
    NEXT_PUBLIC_SUPABASE_URL=$NEXT_PUBLIC_SUPABASE_URL \
    NEXT_PUBLIC_SUPABASE_ANON_KEY=$NEXT_PUBLIC_SUPABASE_ANON_KEY \
    NEXT_PUBLIC_POSTHOG_KEY=$NEXT_PUBLIC_POSTHOG_KEY \
    NEXT_PUBLIC_POSTHOG_HOST=$NEXT_PUBLIC_POSTHOG_HOST \
    R2_PUBLIC_BASE_URL=$R2_PUBLIC_BASE_URL
# next/font downloads the Google fonts here, once, and self-hosts them (needs network at build).
RUN pnpm build

# ---------- runtime: only the traced server, static assets and public/ ----------
FROM ${NODE_IMAGE} AS runtime
LABEL org.opencontainers.image.title="montakun-frontend-prompts" \
      org.opencontainers.image.source="https://github.com/Montakun/frontend-prompts" \
      org.opencontainers.image.licenses="AGPL-3.0-only"
ARG NEXT_PUBLIC_SITE_URL=http://localhost:3000
ENV NODE_ENV=production \
    NEXT_TELEMETRY_DISABLED=1 \
    PORT=3000 \
    HOSTNAME=0.0.0.0 \
    BACKEND_URL=http://backend:4000 \
    NEXT_PUBLIC_SITE_URL=$NEXT_PUBLIC_SITE_URL
WORKDIR /app
COPY --from=build --chown=node:node /app/.next/standalone ./
COPY --from=build --chown=node:node /app/.next/static ./.next/static
COPY --from=build --chown=node:node /app/public ./public
USER node
EXPOSE 3000
# /robots.txt is static: answers without touching the backend.
HEALTHCHECK --interval=15s --timeout=5s --start-period=20s --retries=3 \
    CMD node -e "fetch('http://127.0.0.1:'+(process.env.PORT||3000)+'/robots.txt').then(r=>process.exit(r.ok?0:1),()=>process.exit(1))"
CMD ["node", "server.js"]
