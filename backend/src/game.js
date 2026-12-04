// Couche « idle game » : l'XP d'un projet vient de ses tâches terminées.
// Le calcul est pur (aucun accès BDD) pour être testé facilement.

export const XP_BY_PRIORITY = { basse: 10, normale: 30, haute: 50 };
export const XP_PER_LEVEL = 100;

// Rang affiché dans le losange doré, débloqué par niveau.
const RANKS = [
  { rank: 'S', minLevel: 11 },
  { rank: 'A', minLevel: 8 },
  { rank: 'B', minLevel: 5 },
  { rank: 'C', minLevel: 3 },
  { rank: 'D', minLevel: 1 },
];

export function xpForTask(task) {
  return XP_BY_PRIORITY[task.priority] ?? XP_BY_PRIORITY.normale;
}

export function rankForLevel(level) {
  return RANKS.find((r) => level >= r.minLevel).rank;
}

export function nextRank(level) {
  const upcoming = [...RANKS].reverse().find((r) => r.minLevel > level);
  return upcoming ? { rank: upcoming.rank, atLevel: upcoming.minLevel } : null;
}

export function progressFromTasks(tasks) {
  const xp = tasks
    .filter((t) => t.status === 'done')
    .reduce((sum, t) => sum + xpForTask(t), 0);
  const level = Math.floor(xp / XP_PER_LEVEL) + 1;
  return {
    xp,
    level,
    rank: rankForLevel(level),
    xpIntoLevel: xp % XP_PER_LEVEL,
    xpPerLevel: XP_PER_LEVEL,
    nextRank: nextRank(level),
    counts: {
      todo: tasks.filter((t) => t.status === 'todo').length,
      doing: tasks.filter((t) => t.status === 'doing').length,
      done: tasks.filter((t) => t.status === 'done').length,
    },
  };
}
