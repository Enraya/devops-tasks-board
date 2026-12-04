# ---- Étape 1 : build de l'application React avec Vite ----
FROM node:24-alpine AS build
WORKDIR /app
COPY package*.json ./
RUN npm ci
COPY . .
# Vide par défaut : le front appelle /api, relayé par Nginx.
ARG VITE_API_URL=""
ENV VITE_API_URL=$VITE_API_URL
RUN npm run build

# ---- Étape 2 : service des fichiers statiques ----
# L'image finale ne contient ni Node ni les sources : seulement Nginx et dist/.
# nginx-unprivileged tourne sans root et écoute sur 8080.
FROM nginxinc/nginx-unprivileged:1.29-alpine
ENV API_URL=http://backend:3000
COPY nginx.conf.template /etc/nginx/templates/default.conf.template
COPY --from=build /app/dist /usr/share/nginx/html
EXPOSE 8080
