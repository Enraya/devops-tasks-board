// Logique d'affichage pure (testée avec Vitest).

export const COLUMNS = [
  { status: 'todo', sfx: 'ドン', label: 'À faire', hint: 'Le coup de gong du lancement' },
  { status: 'doing', sfx: 'ゴゴゴ', label: 'En cours', hint: 'La tension monte' },
  { status: 'done', sfx: 'バン', label: 'Terminé', hint: 'Impact : tâche bouclée' },
];

export const PRIORITIES = [
  { value: 'haute', label: 'Haute' },
  { value: 'normale', label: 'Normale' },
  { value: 'basse', label: 'Basse' },
];

export const TYPES = [
  { value: 'general', label: 'Général' },
  { value: 'ci-cd', label: 'CI/CD' },
  { value: 'securite', label: 'Sécurité' },
  { value: 'docker', label: 'Docker' },
  { value: 'kubernetes', label: 'Kubernetes' },
  { value: 'cloud', label: 'Cloud' },
  { value: 'bdd', label: 'BDD' },
];

const PRIORITY_WEIGHT = { haute: 0, normale: 1, basse: 2 };

export const SORTS = [
  { value: 'recent', label: 'Plus récentes' },
  { value: 'priority', label: 'Priorité' },
  { value: 'xp', label: 'XP' },
  { value: 'title', label: 'Titre (A-Z)' },
];

export function labelOf(list, value) {
  return list.find((item) => item.value === value)?.label ?? value;
}

export function filterTasks(tasks, { projectId = 'all', type = 'all', query = '' } = {}) {
  const q = query.trim().toLowerCase();
  return tasks.filter(
    (t) =>
      (projectId === 'all' || t.projectId === Number(projectId)) &&
      (type === 'all' || t.type === type) &&
      (!q || t.title.toLowerCase().includes(q)),
  );
}

export function sortTasks(tasks, sort = 'recent') {
  const copy = [...tasks];
  switch (sort) {
    case 'priority':
      return copy.sort((a, b) => PRIORITY_WEIGHT[a.priority] - PRIORITY_WEIGHT[b.priority]);
    case 'xp':
      return copy.sort((a, b) => b.xp - a.xp);
    case 'title':
      return copy.sort((a, b) => a.title.localeCompare(b.title, 'fr'));
    default:
      return copy.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt) || b.id - a.id);
  }
}

export function neighbourStatus(status, direction) {
  const index = COLUMNS.findIndex((c) => c.status === status) + direction;
  return COLUMNS[index]?.status ?? null;
}
