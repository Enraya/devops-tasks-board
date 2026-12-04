import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { progressFromTasks, rankForLevel, xpForTask } from '../src/game.js';

describe('Progression idle', () => {
  it("l'XP dépend de la priorité", () => {
    assert.equal(xpForTask({ priority: 'basse' }), 10);
    assert.equal(xpForTask({ priority: 'normale' }), 30);
    assert.equal(xpForTask({ priority: 'haute' }), 50);
  });

  it('seules les tâches terminées rapportent de l\'XP', () => {
    const p = progressFromTasks([
      { priority: 'haute', status: 'done' },
      { priority: 'haute', status: 'doing' },
      { priority: 'haute', status: 'todo' },
    ]);
    assert.equal(p.xp, 50);
    assert.deepEqual(p.counts, { todo: 1, doing: 1, done: 1 });
  });

  it('100 XP par niveau', () => {
    const tasks = Array.from({ length: 5 }, () => ({ priority: 'haute', status: 'done' }));
    const p = progressFromTasks(tasks);
    assert.equal(p.xp, 250);
    assert.equal(p.level, 3);
    assert.equal(p.xpIntoLevel, 50);
  });

  it('les rangs suivent les paliers D, C, B, A, S', () => {
    assert.deepEqual([1, 3, 5, 8, 11, 40].map(rankForLevel), ['D', 'C', 'B', 'A', 'S', 'S']);
  });

  it('indique le prochain rang à débloquer', () => {
    assert.deepEqual(progressFromTasks([]).nextRank, { rank: 'C', atLevel: 3 });
  });
});
