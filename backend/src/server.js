import { config } from './config.js';
import { createPool } from './db.js';
import { createRepository } from './repository.js';
import { createApp } from './app.js';

const pool = createPool();
const app = createApp({ repo: createRepository(pool), corsOrigin: config.corsOrigin });

const server = app.listen(config.port, () => {
  console.log(`API DevOps Tasks Board à l'écoute sur le port ${config.port}`);
});

// Arrêt propre : Kubernetes et Docker envoient SIGTERM avant de tuer le conteneur.
function shutdown(signal) {
  console.log(`${signal} reçu, arrêt en cours...`);
  server.close(() => pool.end().then(() => process.exit(0)));
}
process.on('SIGTERM', () => shutdown('SIGTERM'));
process.on('SIGINT', () => shutdown('SIGINT'));
