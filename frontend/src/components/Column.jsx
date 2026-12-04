import { useState } from 'react';
import TaskCard from './TaskCard.jsx';

export default function Column({ column, tasks, onMove, onDelete, onDropTask }) {
  const [over, setOver] = useState(false);
  return (
    <section
      className={`panel column column-${column.status}${over ? ' column-over' : ''}`}
      aria-labelledby={`col-${column.status}`}
      onDragOver={(e) => {
        e.preventDefault();
        setOver(true);
      }}
      onDragLeave={() => setOver(false)}
      onDrop={(e) => {
        e.preventDefault();
        setOver(false);
        onDropTask(Number(e.dataTransfer.getData('text/plain')), column.status);
      }}
    >
      <h2 className="column-head" id={`col-${column.status}`} title={column.hint}>
        <span className="sfx" aria-hidden="true">
          {column.sfx}
        </span>
        <span className="column-label">
          {column.label} · {tasks.length}
        </span>
      </h2>
      <div className="column-body">
        {tasks.map((task) => (
          <TaskCard key={task.id} task={task} onMove={onMove} onDelete={onDelete} />
        ))}
        {tasks.length === 0 && <p className="column-empty">Glisse une tâche ici.</p>}
      </div>
    </section>
  );
}
