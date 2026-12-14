# syntax=docker/dockerfile:1

# --- Stage 1: build the app (Node) ---
FROM node:20-alpine AS build
WORKDIR /app

# Dependency layer stays cached as long as the manifests do not change
COPY package.json package-lock.json ./
RUN npm ci

COPY . .
RUN npm run build

# --- Stage 2: static runtime (Nginx) ---
FROM nginx:1.27-alpine AS runtime

# SPA config: every route falls back to index.html
COPY nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build /app/dist /usr/share/nginx/html

EXPOSE 80
HEALTHCHECK CMD wget -q --spider http://localhost/ || exit 1
CMD ["nginx", "-g", "daemon off;"]
