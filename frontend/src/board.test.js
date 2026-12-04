import { describe, expect, it } from 'vitest';
import { filterTasks, neighbourStatus, sortTasks } from './board.js';

const tasks = [
  { id: 1, title: 'Scan Trivy', projectId: 1, type: 'securite', priority: 'normale', xp: 30, createdAt: '2026-12-01' },
  { id: 2, title: 'Ajouter un probe', projectId: 2, type: 'kubernetes', priority: 'haute', xp: 50, createdAt: '2026-12-03' },
  { id: 3, title: 'README', projectId: 1, type: 'general', priority: 'basse', xp: 10, createdAt: '2026-12-02' },
];

describe('filterTasks', () => {
  it('filtre par projet, type et recherche', () => {
    expect(filterTasks(tasks, { projectId: '1' }).map((t) => t.id)).toEqual([1, 3]);
    expect(filterTasks(tasks, { type: 'kubernetes' }).map((t) => t.id)).toEqual([2]);
    expect(filterTasks(tasks, { query: 'TRIVY' }).map((t) => t.id)).toEqual([1]);
  });
});

describe('sortTasks', () => {
  it('trie par priorité, XP, titre et date', () => {
    expect(sortTasks(tasks, 'priority').map((t) => t.id)).toEqual([2, 1, 3]);
    expect(sortTasks(tasks, 'xp').map((t) => t.id)).toEqual([2, 1, 3]);
    expect(sortTasks(tasks, 'title').map((t) => t.id)).toEqual([2, 3, 1]);
    expect(sortTasks(tasks, 'recent').map((t) => t.id)).toEqual([2, 3, 1]);
  });

  it('ne modifie pas le tableau d\'origine', () => {
    sortTasks(tasks, 'xp');
    expect(tasks[0].id).toBe(1);
  });
});

describe('neighbourStatus', () => {
  it('donne la colonne voisine ou null', () => {
    expect(neighbourStatus('todo', 1)).toBe('doing');
    expect(neighbourStatus('done', -1)).toBe('doing');
    expect(neighbourStatus('todo', -1)).toBeNull();
    expect(neighbourStatus('done', 1)).toBeNull();
  });
});
