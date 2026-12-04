// Configuration lue depuis l'environnement (12-factor) : rien n'est codé en dur.
// En local : docker-compose ; sur Kubernetes : ConfigMap + Secret ; sur Render : variables du service.
const databaseUrl = process.env.DATABASE_URL;

// TLS vers PostgreSQL : forcé par DATABASE_SSL=true|false, sinon déduit de l'URL.
// L'URL externe d'une base Render (*.render.com) exige TLS ; l'URL interne Render,
// docker-compose et Minikube n'en utilisent pas.
function sslFrom(url, flag) {
  if (flag === 'true') return true;
  if (flag === 'false') return false;
  return /\.render\.com/.test(url ?? '');
}

export const config = {
  port: Number(process.env.PORT) || 3000,
  databaseUrl,
  databaseSsl: sslFrom(databaseUrl, process.env.DATABASE_SSL),
  corsOrigin: process.env.CORS_ORIGIN || '*',
};

export { sslFrom };
