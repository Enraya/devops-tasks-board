# Image de production de l'API.
# Base alpine : image légère (surface d'attaque réduite).
FROM node:24-alpine

ENV NODE_ENV=production
WORKDIR /app

# Les dépendances d'abord : cette couche reste en cache tant que package*.json ne change pas.
COPY package*.json ./
RUN npm ci --omit=dev && npm cache clean --force

COPY src ./src

# On ne tourne pas en root (bonne pratique DevSecOps) : l'image node fournit l'utilisateur "node".
USER node

EXPOSE 3000
HEALTHCHECK --interval=10s --timeout=3s --start-period=5s --retries=3 \
  CMD wget -qO- http://localhost:3000/health || exit 1

CMD ["node", "src/server.js"]
