export const STATUSES = ['todo', 'doing', 'done'];
export const PRIORITIES = ['basse', 'normale', 'haute'];
export const TYPES = ['general', 'ci-cd', 'securite', 'docker', 'kubernetes', 'cloud', 'bdd'];

// Retourne une liste d'erreurs lisibles (vide si la tâche est valide).
export function validateNewTask(body) {
  const errors = [];
  const title = typeof body?.title === 'string' ? body.title.trim() : '';
  if (!title) errors.push('Le titre est obligatoire.');
  if (title.length > 200) errors.push('Le titre dépasse 200 caractères.');
  if (body?.projectId !== undefined && body.projectId !== null && !Number.isInteger(Number(body.projectId))) {
    errors.push('projectId doit être un entier.');
  }
  if (body?.status !== undefined && !STATUSES.includes(body.status)) {
    errors.push(`status doit valoir : ${STATUSES.join(', ')}.`);
  }
  if (body?.priority !== undefined && !PRIORITIES.includes(body.priority)) {
    errors.push(`priority doit valoir : ${PRIORITIES.join(', ')}.`);
  }
  if (body?.type !== undefined && !TYPES.includes(body.type)) {
    errors.push(`type doit valoir : ${TYPES.join(', ')}.`);
  }
  return errors;
}

export function validateStatus(status) {
  return STATUSES.includes(status) ? [] : [`status doit valoir : ${STATUSES.join(', ')}.`];
}
