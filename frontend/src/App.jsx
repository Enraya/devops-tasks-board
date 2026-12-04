import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { API_URL, api } from './api.js';
import { COLUMNS, SORTS, TYPES, filterTasks, sortTasks } from './board.js';
import Column from './components/Column.jsx';
import ProgressHeader from './components/ProgressHeader.jsx';
import TaskForm from './components/TaskForm.jsx';

export default function App() {
  const [projects, setProjects] = useState([]);
  const [tasks, setTasks] = useState([]);
  const [stats, setStats] = useState(null);
  const [apiUp, setApiUp] = useState(null);
  const [error, setError] = useState('');
  const [filters, setFilters] = useState({ projectId: 'all', type: 'all', query: '' });
  const [sort, setSort] = useState('recent');
  const [toast, setToast] = useState('');
  const lastLevel = useRef(null);

  const refresh = useCallback(async () => {
    try {
      const [p, t, s] = await Promise.all([api.projects(), api.tasks(), api.stats()]);
      setProjects(p);
      setTasks(t);
      setStats(s);
      setApiUp(true);
      setError('');
      if (lastLevel.current !== null && s.level > lastLevel.current) {
        setToast(`Niveau ${s.level} atteint · rang ${s.rank}`);
      }
      lastLevel.current = s.level;
    } catch {
      setApiUp(false);
      setError("Impossible de joindre l'API. Vérifie que le backend et la base tournent, puis recharge la page.");
    }
  }, []);

  useEffect(() => {
    refresh();
  }, [refresh]);

  useEffect(() => {
    if (!toast) return undefined;
    const timer = setTimeout(() => setToast(''), 3200);
    return () => clearTimeout(timer);
  }, [toast]);

  const visible = useMemo(() => sortTasks(filterTasks(tasks, filters), sort), [tasks, filters, sort]);

  async function run(action) {
    try {
      await action();
      await refresh();
    } catch (err) {
      setError(err.message);
    }
  }

  const createTask = async (task) => {
    await api.createTask(task);
    await refresh();
  };
  const moveTask = (task, status) => status && run(() => api.moveTask(task.id, status));
  const dropTask = (id, status) => {
    const task = tasks.find((t) => t.id === id);
    if (task && task.status !== status) moveTask(task, status);
  };
  const deleteTask = (task) => {
    if (window.confirm(`Supprimer « ${task.title} » ?`)) run(() => api.deleteTask(task.id));
  };

  const setFilter = (field) => (e) => setFilters({ ...filters, [field]: e.target.value });

  return (
    <div className="page">
      <a className="skip-link" href="#board">
        Aller au tableau
      </a>
      <header className="masthead">
        <div>
          <h1>DevOps Tasks Board</h1>
          <p className="subtitle">
            Le kanban des tâches DevOps et DevSecOps d'un projet.{' '}
            <span className={`api-status api-${apiUp === null ? 'wait' : apiUp ? 'up' : 'down'}`}>
              API {apiUp === null ? 'en attente' : apiUp ? 'en ligne' : 'injoignable'}
            </span>{' '}
            <code className="api-url">{API_URL}</code>
          </p>
        </div>
        <ProgressHeader stats={stats} />
      </header>

      <nav className="filters" aria-label="Filtres">
        <div className="chips" role="group" aria-label="Projet">
          <button
            type="button"
            className={`chip-btn${filters.projectId === 'all' ? ' active' : ''}`}
            aria-pressed={filters.projectId === 'all'}
            onClick={() => setFilters({ ...filters, projectId: 'all' })}
          >
            Tous
          </button>
          {projects.map((p) => (
            <button
              type="button"
              key={p.id}
              className={`chip-btn${filters.projectId === String(p.id) ? ' active' : ''}`}
              aria-pressed={filters.projectId === String(p.id)}
              onClick={() => setFilters({ ...filters, projectId: String(p.id) })}
            >
              {p.name}
              <span className="chip-level">niv. {p.progress.level}</span>
            </button>
          ))}
        </div>
        <div className="tools">
          <label className="field field-inline">
            <span>Recherche</span>
            <input type="search" value={filters.query} onChange={setFilter('query')} placeholder="Trivy" />
          </label>
          <label className="field field-inline">
            <span>Type</span>
            <select value={filters.type} onChange={setFilter('type')}>
              <option value="all">Tous</option>
              {TYPES.map((t) => (
                <option key={t.value} value={t.value}>
                  {t.label}
                </option>
              ))}
            </select>
          </label>
          <label className="field field-inline">
            <span>Tri</span>
            <select value={sort} onChange={(e) => setSort(e.target.value)}>
              {SORTS.map((s) => (
                <option key={s.value} value={s.value}>
                  {s.label}
                </option>
              ))}
            </select>
          </label>
        </div>
      </nav>

      <TaskForm projects={projects} onCreate={createTask} />

      {error && (
        <p className="banner-error" role="alert">
          {error}
        </p>
      )}

      <main className="board" id="board">
        {COLUMNS.map((column) => (
          <Column
            key={column.status}
            column={column}
            tasks={visible.filter((t) => t.status === column.status)}
            onMove={moveTask}
            onDelete={deleteTask}
            onDropTask={dropTask}
          />
        ))}
      </main>

      <footer className="footer">
        Mini-projet DevOps MAALSI · React, Express, PostgreSQL · Docker, Kubernetes, Render
        <span className="footer-build"> · build {import.meta.env.VITE_BUILD_COMMIT}</span>
      </footer>

      <div className="toast-zone" aria-live="polite">
        {toast && <div className="toast">{toast}</div>}
      </div>
    </div>
  );
}
