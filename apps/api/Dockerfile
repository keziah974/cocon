# Image de production de l'API.
# À construire depuis la racine du dépôt : docker build -f apps/api/Dockerfile -t cocon-api .
FROM node:22-alpine AS build
WORKDIR /app
COPY package.json package-lock.json ./
COPY packages/shared/package.json packages/shared/
COPY apps/api/package.json apps/api/
COPY apps/web/package.json apps/web/
RUN npm ci
COPY tsconfig.base.json ./
COPY packages/shared packages/shared
COPY apps/api apps/api
RUN npm run build --workspace @cocon/api

FROM node:22-alpine
ENV NODE_ENV=production
WORKDIR /app
COPY package.json package-lock.json ./
COPY packages/shared/package.json packages/shared/
COPY apps/api/package.json apps/api/
COPY apps/web/package.json apps/web/
# Uniquement les dépendances d'exécution de l'API (le package partagé est embarqué dans le bundle).
RUN npm ci --omit=dev --workspace @cocon/api && npm cache clean --force
COPY --from=build /app/apps/api/dist apps/api/dist
COPY apps/api/drizzle apps/api/drizzle
# Utilisateur non privilégié + dossier des factures (monté en volume)
RUN mkdir -p /data/uploads && chown -R node:node /data
USER node
WORKDIR /app/apps/api
ENV UPLOAD_DIR=/data/uploads HOST=0.0.0.0 PORT=3000
EXPOSE 3000
HEALTHCHECK --interval=30s --timeout=3s --start-period=20s \
  CMD wget -qO- http://127.0.0.1:3000/api/health >/dev/null || exit 1
# Applique les migrations puis démarre le serveur.
CMD ["sh", "-c", "node dist/db/migrate.js && exec node dist/server.js"]
