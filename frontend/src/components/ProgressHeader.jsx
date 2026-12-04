export default function ProgressHeader({ stats }) {
  if (!stats) return null;
  const percent = Math.round((stats.xpIntoLevel / stats.xpPerLevel) * 100);
  return (
    <div className="progress" aria-label={`Rang ${stats.rank}, niveau ${stats.level}`}>
      <div className="rank" key={stats.rank}>
        <span>{stats.rank}</span>
      </div>
      <div className="progress-body">
        <p className="progress-level">
          Niveau {stats.level} · {stats.xpIntoLevel} / {stats.xpPerLevel} XP
        </p>
        <div
          className="xp-bar"
          role="progressbar"
          aria-valuemin={0}
          aria-valuemax={stats.xpPerLevel}
          aria-valuenow={stats.xpIntoLevel}
          aria-label="Progression vers le niveau suivant"
        >
          <div className="xp-fill" style={{ width: `${percent}%` }} />
        </div>
        <p className="progress-next">
          {stats.nextRank
            ? `Rang ${stats.nextRank.rank} au niveau ${stats.nextRank.atLevel} · ${stats.xp} XP au total`
            : `Rang maximal atteint · ${stats.xp} XP au total`}
        </p>
      </div>
    </div>
  );
}
