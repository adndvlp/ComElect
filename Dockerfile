FROM node:24.22.3-alpine3.24 AS base
RUN apk upgrade --no-cache

FROM base AS dependencies
WORKDIR /app
COPY package.json package-lock.json .npmrc ./
RUN npm ci

FROM dependencies AS build
COPY . .
RUN npm run build \
    && mkdir /app/distribution-licenses \
    && cp THIRD_PARTY_NOTICES.md /app/distribution-licenses/ \
    && if [ -f LICENSE ]; then cp LICENSE /app/distribution-licenses/; fi

FROM base AS production-dependencies
WORKDIR /app
COPY package.json package-lock.json .npmrc ./
RUN npm ci --omit=dev && npm cache clean --force

FROM base AS runtime
WORKDIR /app
ENV NODE_ENV=production NEXT_TELEMETRY_DISABLED=1 HOSTNAME=0.0.0.0 PORT=3000 MEDIA_PATH=/app/data/media
RUN npm install --global --ignore-scripts npm@12.2.3 && npm cache clean --force
COPY --from=production-dependencies /app/node_modules ./node_modules
COPY --from=build --chown=node:node /app/package.json /app/next.config.ts /app/payload.config.ts /app/payload-types.ts /app/tsconfig.json ./
COPY --from=build --chown=node:node /app/.next ./.next
COPY --from=build /app/distribution-licenses ./licenses
COPY --from=build /app/public ./public
COPY --from=build /app/app ./app
COPY --from=build /app/src ./src
COPY --from=build /app/scripts ./scripts
RUN mkdir -p /app/data/media /app/.next/cache && chown -R node:node /app/data /app/.next/cache
USER node
EXPOSE 3000
HEALTHCHECK --interval=15s --timeout=5s --start-period=30s --retries=3 CMD ["node", "scripts/healthcheck.mjs"]
CMD ["node", "scripts/start.mjs"]
