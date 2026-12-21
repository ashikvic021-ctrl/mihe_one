# MIHE ONE hosted demo: one Node server, PGlite data in DATA_DIR.
FROM node:22-bookworm-slim AS build
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci
COPY . .
# Build, then create and seed the synthetic database here: first-time seeding needs about
# 650 MB, more than a 512 MB instance has, while opening a seeded database needs about 350 MB.
RUN npm run build \
  && DATA_DIR=/app/.data/seed npm run db:reset \
  && npm prune --omit=dev

FROM node:22-bookworm-slim
WORKDIR /app
ENV NODE_ENV=production NEXT_TELEMETRY_DISABLED=1 DATA_DIR=/data/pglite PORT=3000
COPY --from=build /app ./
EXPOSE 3000
# Start from the pre-seeded database when DATA_DIR is empty (first start, or every start
# on a host without a persistent disk).
CMD ["sh", "-c", "[ -f \"$DATA_DIR/PG_VERSION\" ] || { mkdir -p \"$(dirname \"$DATA_DIR\")\" && rm -rf \"$DATA_DIR\" && cp -r /app/.data/seed \"$DATA_DIR\"; }; exec node_modules/.bin/next start"]
