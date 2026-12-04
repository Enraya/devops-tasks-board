import { useState } from 'react';
import { PRIORITIES, TYPES } from '../board.js';

const EMPTY = { title: '', projectId: '', type: 'general', priority: 'normale' };

export default function TaskForm({ projects, onCreate }) {
  const [form, setForm] = useState(EMPTY);
  const [error, setError] = useState('');
  const [sending, setSending] = useState(false);

  const update = (field) => (e) => {
    setForm({ ...form, [field]: e.target.value });
    if (error) setError('');
  };

  async function submit(e) {
    e.preventDefault();
    if (!form.title.trim()) {
      setError('Donne un titre à la tâche.');
      return;
    }
    setSending(true);
    try {
      await onCreate({ ...form, projectId: form.projectId ? Number(form.projectId) : null });
      setForm({ ...EMPTY, projectId: form.projectId });
    } catch (err) {
      setError(err.message);
    } finally {
      setSending(false);
    }
  }

  return (
    <form className="task-form panel" onSubmit={submit} noValidate>
      <label className="field field-title">
        <span>Nouvelle tâche</span>
        <input
          value={form.title}
          onChange={update('title')}
          placeholder="Ajouter un scan SAST au pipeline"
          maxLength={200}
          aria-invalid={Boolean(error)}
          aria-describedby={error ? 'task-form-error' : undefined}
        />
      </label>
      <label className="field">
        <span>Projet</span>
        <select value={form.projectId} onChange={update('projectId')}>
          <option value="">Aucun</option>
          {projects.map((p) => (
            <option key={p.id} value={p.id}>
              {p.name}
            </option>
          ))}
        </select>
      </label>
      <label className="field">
        <span>Type</span>
        <select value={form.type} onChange={update('type')}>
          {TYPES.map((t) => (
            <option key={t.value} value={t.value}>
              {t.label}
            </option>
          ))}
        </select>
      </label>
      <label className="field">
        <span>Priorité</span>
        <select value={form.priority} onChange={update('priority')}>
          {PRIORITIES.map((p) => (
            <option key={p.value} value={p.value}>
              {p.label}
            </option>
          ))}
        </select>
      </label>
      <button className="btn-primary" type="submit" disabled={sending}>
        {sending ? 'Ajout…' : 'Ajouter'}
      </button>
      {error && (
        <p className="form-error" id="task-form-error" role="alert">
          {error}
        </p>
      )}
    </form>
  );
}
