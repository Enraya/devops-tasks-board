import { PRIORITIES, TYPES, labelOf, neighbourStatus } from '../board.js';

export default function TaskCard({ task, onMove, onDelete }) {
  const previous = neighbourStatus(task.status, -1);
  const next = neighbourStatus(task.status, 1);
  const done = task.status === 'done';

  return (
    <article
      className={`card${done ? ' card-done' : ''}`}
      draggable
      onDragStart={(e) => {
        e.dataTransfer.setData('text/plain', String(task.id));
        e.dataTransfer.effectAllowed = 'move';
      }}
    >
      <h3 className="card-title">{task.title}</h3>
      {task.projectName && <p className="card-project">{task.projectName}</p>}
      <div className="card-tags">
        <span className={`chip chip-${task.priority}`}>{labelOf(PRIORITIES, task.priority)}</span>
        <span className="chip">{labelOf(TYPES, task.type)}</span>
        <span className={`xp${done ? ' xp-earned' : ''}`}>{done ? `${task.xp} XP gagnés` : `+${task.xp} XP`}</span>
      </div>
      <div className="card-actions">
        <button type="button" onClick={() => onMove(task, previous)} disabled={!previous} aria-label={`Reculer « ${task.title} »`}>
          ←
        </button>
        <button type="button" onClick={() => onMove(task, next)} disabled={!next} aria-label={`Avancer « ${task.title} »`}>
          →
        </button>
        <button type="button" className="btn-delete" onClick={() => onDelete(task)} aria-label={`Supprimer « ${task.title} »`}>
          ✕
        </button>
      </div>
      {done && (
        <div className="hanko" aria-hidden="true">
          済
        </div>
      )}
    </article>
  );
}
