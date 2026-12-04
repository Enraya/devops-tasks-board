// URL de l'API :
// - Docker / Kubernetes : "/api", relayé par Nginx vers le service backend (pas de CORS) ;
// - Render : VITE_API_URL (https://...onrender.com), injectée au moment du build.
export const API_URL = (import.meta.env.VITE_API_URL || '/api').replace(/\/$/, '');

async function request(path, options = {}) {
  const res = await fetch(`${API_URL}${path}`, {
    headers: { 'Content-Type': 'application/json' },
    ...options,
  });
  if (res.status === 204) return null;
  const body = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(body.errors?.join(' ') || `L'API a répondu ${res.status}.`);
  }
  return body;
}

export const api = {
  health: () => request('/health'),
  projects: () => request('/projects'),
  tasks: () => request('/tasks'),
  stats: () => request('/stats'),
  createTask: (task) => request('/tasks', { method: 'POST', body: JSON.stringify(task) }),
  moveTask: (id, status) => request(`/tasks/${id}`, { method: 'PATCH', body: JSON.stringify({ status }) }),
  deleteTask: (id) => request(`/tasks/${id}`, { method: 'DELETE' }),
};
