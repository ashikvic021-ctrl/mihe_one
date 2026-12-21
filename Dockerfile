# MIHE ONE hosted demo: one Node server, PGlite data on a mounted disk at /data.
FROM node:22-bookworm-slim AS build
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci
COPY . .
RUN npm run build && npm prune --omit=dev

FROM node:22-bookworm-slim
WORKDIR /app
ENV NODE_ENV=production NEXT_TELEMETRY_DISABLED=1 DATA_DIR=/data/pglite PORT=3000
COPY --from=build /app ./
EXPOSE 3000
CMD ["node_modules/.bin/next", "start"]
