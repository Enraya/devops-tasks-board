import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import request from 'supertest';
import { createApp } from '../src/app.js';
import { createFakeRepo } from './fake-repo.js';

const makeApp = (opts) => createApp({ repo: createFakeRepo(opts) });

describe('Sondes Kubernetes', () => {
  it('GET /health répond 200 même si la BDD est coupée', async () => {
    const res = await request(makeApp({ dbUp: false })).get('/health');
    assert.equal(res.status, 200);
    assert.equal(res.body.status, 'ok');
  });

  it('GET /ready répond 200 quand la BDD répond', async () => {
    const res = await request(makeApp()).get('/ready');
    assert.equal(res.status, 200);
  });

  it('GET /ready répond 503 quand la BDD est coupée', async () => {
    const res = await request(makeApp({ dbUp: false })).get('/ready');
    assert.equal(res.status, 503);
  });
});

describe('Projets', () => {
  it('GET /projects renvoie les projets avec leur progression', async () => {
    const res = await request(makeApp()).get('/projects');
    assert.equal(res.status, 200);
    assert.equal(res.body.length, 2);
    assert.equal(res.body[0].progress.xp, 50);
  });
});

describe('Tâches', () => {
  it('GET /tasks renvoie les tâches avec leur XP', async () => {
    const res = await request(makeApp()).get('/tasks');
    assert.equal(res.status, 200);
    assert.equal(res.body.length, 2);
    assert.ok(res.body.every((t) => typeof t.xp === 'number'));
  });

  it('GET /tasks?projectId filtre par projet', async () => {
    const res = await request(makeApp()).get('/tasks?projectId=2');
    assert.deepEqual(res.body.map((t) => t.id), [2]);
  });

  it('POST /tasks crée une tâche', async () => {
    const app = makeApp();
    const res = await request(app)
      .post('/tasks')
      .send({ title: '  Ajouter un livenessProbe ', projectId: 1, type: 'kubernetes', priority: 'haute' });
    assert.equal(res.status, 201);
    assert.equal(res.body.title, 'Ajouter un livenessProbe');
    assert.equal(res.body.xp, 50);
    const list = await request(app).get('/tasks');
    assert.equal(list.body.length, 3);
  });

  it('POST /tasks refuse une tâche sans titre', async () => {
    const res = await request(makeApp()).post('/tasks').send({ title: '   ' });
    assert.equal(res.status, 400);
    assert.match(res.body.errors[0], /titre/);
  });

  it('POST /tasks refuse une priorité inconnue', async () => {
    const res = await request(makeApp()).post('/tasks').send({ title: 'x', priority: 'urgente' });
    assert.equal(res.status, 400);
  });

  it('POST /tasks refuse un JSON invalide', async () => {
    const res = await request(makeApp())
      .post('/tasks')
      .set('Content-Type', 'application/json')
      .send('{pas du json');
    assert.equal(res.status, 400);
  });

  it('PATCH /tasks/:id change le statut', async () => {
    const res = await request(makeApp()).patch('/tasks/2').send({ status: 'doing' });
    assert.equal(res.status, 200);
    assert.equal(res.body.status, 'doing');
  });

  it('PATCH /tasks/:id renvoie 404 pour une tâche inconnue', async () => {
    const res = await request(makeApp()).patch('/tasks/999').send({ status: 'done' });
    assert.equal(res.status, 404);
  });

  it('DELETE /tasks/:id supprime la tâche', async () => {
    const app = makeApp();
    assert.equal((await request(app).delete('/tasks/1')).status, 204);
    assert.equal((await request(app).delete('/tasks/1')).status, 404);
  });
});

describe('Stats', () => {
  it('GET /stats calcule XP, niveau et rang', async () => {
    const res = await request(makeApp()).get('/stats');
    assert.equal(res.status, 200);
    assert.equal(res.body.xp, 50);
    assert.equal(res.body.level, 1);
    assert.equal(res.body.rank, 'D');
  });

  it('route inconnue → 404 JSON', async () => {
    const res = await request(makeApp()).get('/nope');
    assert.equal(res.status, 404);
  });
});
