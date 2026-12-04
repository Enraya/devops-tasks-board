// Dépôt en mémoire qui imite repository.js : les tests tournent sans PostgreSQL (utile en CI).
export function createFakeRepo({ dbUp = true } = {}) {
  const projects = [
    { id: 1, name: 'Plateforme CI/CD', description: 'Pipelines' },
    { id: 2, name: 'Sécurité', description: 'DevSecOps' },
  ];
  let tasks = [
    { id: 1, title: 'Configurer GitHub Actions', projectId: 1, type: 'ci-cd', priority: 'haute', status: 'done' },
    { id: 2, title: 'Scan Trivy', projectId: 2, type: 'securite', priority: 'normale', status: 'todo' },
  ];
  let nextId = 3;
  const withProject = (t) => ({ ...t, projectName: projects.find((p) => p.id === t.projectId)?.name ?? null });

  return {
    async ping() {
      if (!dbUp) throw new Error('db down');
    },
    async listProjects() {
      return projects;
    },
    async listTasks({ projectId } = {}) {
      return tasks.filter((t) => !projectId || t.projectId === projectId).map(withProject);
    },
    async createTask(data) {
      const task = { id: nextId++, ...data };
      tasks.push(task);
      return withProject(task);
    },
    async updateTaskStatus(id, status) {
      const task = tasks.find((t) => t.id === id);
      if (!task) return null;
      task.status = status;
      return withProject(task);
    },
    async deleteTask(id) {
      const before = tasks.length;
      tasks = tasks.filter((t) => t.id !== id);
      return tasks.length < before;
    },
  };
}
