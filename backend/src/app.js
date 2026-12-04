import express from 'express';
import cors from 'cors';
import { progressFromTasks, xpForTask } from './game.js';
import { validateNewTask, validateStatus } from './validation.js';

// L'application reçoit son dépôt de données en paramètre :
// en production c'est PostgreSQL, dans les tests un faux dépôt en mémoire.
export function createApp({ repo, corsOrigin = '*' }) {
  const app = express();
  app.disable('x-powered-by');
  app.use(cors({ origin: corsOrigin }));
  app.use(express.json({ limit: '10kb' }));

  const withXp = (task) => ({ ...task, xp: xpForTask(task) });

  // Liveness : le processus répond. Ne dépend pas de la BDD,
  // sinon Kubernetes redémarrerait le pod à chaque coupure de Postgres.
  app.get('/health', (req, res) => {
    res.json({ status: 'ok', uptime: Math.round(process.uptime()) });
  });

  // Readiness : le pod ne reçoit du trafic que si la BDD répond.
  app.get('/ready', async (req, res) => {
    try {
      await repo.ping();
      res.json({ status: 'ready', database: 'up' });
    } catch {
      res.status(503).json({ status: 'not-ready', database: 'down' });
    }
  });

  app.get('/projects', async (req, res) => {
    const [projects, tasks] = await Promise.all([repo.listProjects(), repo.listTasks()]);
    res.json(
      projects.map((p) => ({
        ...p,
        progress: progressFromTasks(tasks.filter((t) => t.projectId === p.id)),
      })),
    );
  });

  app.get('/tasks', async (req, res) => {
    const projectId = req.query.projectId ? Number(req.query.projectId) : undefined;
    const tasks = await repo.listTasks({ projectId });
    res.json(tasks.map(withXp));
  });

  app.post('/tasks', async (req, res) => {
    const errors = validateNewTask(req.body);
    if (errors.length) return res.status(400).json({ errors });
    const { title, projectId, type, priority, status } = req.body;
    const task = await repo.createTask({
      title: title.trim(),
      projectId: projectId ? Number(projectId) : null,
      type,
      priority,
      status,
    });
    res.status(201).json(withXp(task));
  });

  app.patch('/tasks/:id', async (req, res) => {
    const errors = validateStatus(req.body?.status);
    if (errors.length) return res.status(400).json({ errors });
    const task = await repo.updateTaskStatus(Number(req.params.id), req.body.status);
    if (!task) return res.status(404).json({ errors: ['Tâche introuvable.'] });
    res.json(withXp(task));
  });

  app.delete('/tasks/:id', async (req, res) => {
    const deleted = await repo.deleteTask(Number(req.params.id));
    if (!deleted) return res.status(404).json({ errors: ['Tâche introuvable.'] });
    res.status(204).end();
  });

  // Progression globale (XP, niveau, rang) affichée dans l'en-tête du board.
  app.get('/stats', async (req, res) => {
    const tasks = await repo.listTasks();
    res.json(progressFromTasks(tasks));
  });

  app.use((req, res) => {
    res.status(404).json({ errors: [`Route inconnue : ${req.method} ${req.path}`] });
  });

  // Express 5 transmet les erreurs des handlers async à ce middleware.
  // eslint-disable-next-line no-unused-vars
  app.use((err, req, res, next) => {
    if (err.type === 'entity.parse.failed') {
      return res.status(400).json({ errors: ['JSON invalide.'] });
    }
    console.error(err);
    res.status(500).json({ errors: ['Erreur interne du serveur.'] });
  });

  return app;
}
