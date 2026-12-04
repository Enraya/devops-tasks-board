// Accès aux données : toutes les requêtes SQL sont paramétrées ($1, $2...) pour éviter l'injection SQL.

const TASK_COLUMNS = `
  t.id, t.title, t.type, t.priority, t.status,
  t.project_id AS "projectId", p.name AS "projectName",
  t.created_at AS "createdAt", t.updated_at AS "updatedAt"`;

export function createRepository(pool) {
  return {
    async ping() {
      await pool.query('SELECT 1');
    },

    async listProjects() {
      const { rows } = await pool.query(
        'SELECT id, name, description, created_at AS "createdAt" FROM projects ORDER BY id',
      );
      return rows;
    },

    async listTasks({ projectId } = {}) {
      const params = [];
      let where = '';
      if (projectId) {
        params.push(projectId);
        where = 'WHERE t.project_id = $1';
      }
      const { rows } = await pool.query(
        `SELECT ${TASK_COLUMNS}
         FROM tasks t LEFT JOIN projects p ON p.id = t.project_id
         ${where}
         ORDER BY t.created_at DESC, t.id DESC`,
        params,
      );
      return rows;
    },

    async createTask({ title, projectId = null, type = 'general', priority = 'normale', status = 'todo' }) {
      const { rows } = await pool.query(
        `INSERT INTO tasks (title, project_id, type, priority, status)
         VALUES ($1, $2, $3, $4, $5) RETURNING id`,
        [title, projectId, type, priority, status],
      );
      return this.getTask(rows[0].id);
    },

    async getTask(id) {
      const { rows } = await pool.query(
        `SELECT ${TASK_COLUMNS}
         FROM tasks t LEFT JOIN projects p ON p.id = t.project_id
         WHERE t.id = $1`,
        [id],
      );
      return rows[0] ?? null;
    },

    async updateTaskStatus(id, status) {
      const { rowCount } = await pool.query(
        'UPDATE tasks SET status = $1, updated_at = NOW() WHERE id = $2',
        [status, id],
      );
      return rowCount ? this.getTask(id) : null;
    },

    async deleteTask(id) {
      const { rowCount } = await pool.query('DELETE FROM tasks WHERE id = $1', [id]);
      return rowCount > 0;
    },
  };
}
