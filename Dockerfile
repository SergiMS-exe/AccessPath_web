# AccessPath web: build + servidor SSR (Node) + nginx delante.
#   docker build --target ssr -t accesspath-web-ssr .
#   docker build --target web -t accesspath-web-nginx .
FROM node:24-alpine AS build
WORKDIR /app
COPY package.json package-lock.json .npmrc ./
RUN npm ci --no-audit --no-fund
COPY . .
RUN npm run build

# ---- Servidor SSR (sin root) ----
FROM node:24-alpine AS ssr
WORKDIR /app
ENV NODE_ENV=production PORT=4000
COPY package.json package-lock.json .npmrc ./
RUN npm ci --omit=dev --no-audit --no-fund && npm cache clean --force
COPY --from=build /app/dist/accesspath-web ./dist/accesspath-web
USER node
EXPOSE 4000
# Configuración en tiempo de ejecución: API_ORIGIN, SITE_URL, SSR_ALLOWED_HOSTS
CMD ["node", "dist/accesspath-web/server/server.mjs"]

# ---- nginx: estáticos, compresión, caché, cabeceras y proxy a SSR/API ----
FROM nginx:1.27-alpine AS web
COPY nginx/default.conf.template /etc/nginx/templates/default.conf.template
COPY --from=build /app/dist/accesspath-web/browser /usr/share/nginx/html
ENV SSR_UPSTREAM=ssr:4000 API_UPSTREAM=api:8080 PHOTOS_ORIGIN="" NGINX_PORT=80 \
    NGINX_ENVSUBST_FILTER="^(SSR_UPSTREAM|API_UPSTREAM|PHOTOS_ORIGIN|NGINX_PORT)$"
EXPOSE 80
