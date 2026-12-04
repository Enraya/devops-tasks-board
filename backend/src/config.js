// Configuration lue depuis l'environnement (12-factor) : rien n'est codé en dur.
// En local : docker-compose ; sur Kubernetes : ConfigMap + Secret ; sur Render : variables du service.
export const config = {
  port: Number(process.env.PORT) || 3000,
  databaseUrl: process.env.DATABASE_URL,
  // Render (et la plupart des Postgres managés) imposent TLS ; en local et sur Minikube, pas de TLS.
  databaseSsl: process.env.DATABASE_SSL === 'true',
  corsOrigin: process.env.CORS_ORIGIN || '*',
};
