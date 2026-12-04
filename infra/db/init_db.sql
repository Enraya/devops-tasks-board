-- =====================================================================
-- DevOps Tasks Board : schéma et données de démonstration
-- Idempotent : peut être rejoué sans erreur ni doublon
-- (docker-compose, Kubernetes, restauration Render).
-- =====================================================================

CREATE TABLE IF NOT EXISTS projects (
  id          SERIAL PRIMARY KEY,
  name        VARCHAR(100) NOT NULL UNIQUE,
  description TEXT,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS tasks (
  id          SERIAL PRIMARY KEY,
  title       VARCHAR(200) NOT NULL,
  project_id  INTEGER REFERENCES projects(id) ON DELETE SET NULL,
  type        VARCHAR(30)  NOT NULL DEFAULT 'general'
              CHECK (type IN ('general', 'ci-cd', 'securite', 'docker', 'kubernetes', 'cloud', 'bdd')),
  priority    VARCHAR(10)  NOT NULL DEFAULT 'normale'
              CHECK (priority IN ('basse', 'normale', 'haute')),
  status      VARCHAR(10)  NOT NULL DEFAULT 'todo'
              CHECK (status IN ('todo', 'doing', 'done')),
  created_at  TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
  updated_at  TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
  UNIQUE (title, project_id)
);

CREATE INDEX IF NOT EXISTS idx_tasks_project ON tasks(project_id);
CREATE INDEX IF NOT EXISTS idx_tasks_status  ON tasks(status);

-- ---------------------------------------------------------------------
-- Données de démonstration
-- Les tâches ne sont insérées que si la table est vide : rejouer le script
-- (au redéploiement Render par exemple) ne recrée pas une tâche supprimée.
-- ---------------------------------------------------------------------
INSERT INTO projects (name, description) VALUES
  ('Plateforme CI/CD', 'Pipelines GitHub Actions et GitLab CI'),
  ('Kubernetes',       'Déploiement Minikube : Deployments, Services, probes'),
  ('DevSecOps',        'Scans de sécurité et gestion des secrets'),
  ('Cloud Render',     'Hébergement du front, de l''API et de la base managée')
ON CONFLICT (name) DO NOTHING;

INSERT INTO tasks (title, project_id, type, priority, status)
SELECT v.title, p.id, v.type, v.priority, v.status
FROM (VALUES
  ('Configurer CI/CD avec GitHub Actions', 'Plateforme CI/CD', 'ci-cd',      'haute',   'done'),
  ('Ajouter le lint backend au pipeline',  'Plateforme CI/CD', 'ci-cd',      'normale', 'done'),
  ('Publier les images Docker sur GHCR',   'Plateforme CI/CD', 'docker',     'normale', 'doing'),
  ('Dockeriser l''API backend',            'Kubernetes',       'docker',     'haute',   'done'),
  ('Mettre en place un livenessProbe',     'Kubernetes',       'kubernetes', 'haute',   'doing'),
  ('Externaliser la config en ConfigMap',  'Kubernetes',       'kubernetes', 'normale', 'todo'),
  ('Ajouter un scan SAST',                 'DevSecOps',        'securite',   'haute',   'todo'),
  ('Scanner les images avec Trivy',        'DevSecOps',        'securite',   'normale', 'todo'),
  ('Stocker DATABASE_URL dans un Secret',  'DevSecOps',        'securite',   'haute',   'done'),
  ('Créer la base PostgreSQL managée',     'Cloud Render',     'bdd',        'normale', 'doing'),
  ('Écrire le script de restauration',     'Cloud Render',     'bdd',        'haute',   'todo'),
  ('Rédiger le README de livraison',       'Cloud Render',     'general',    'basse',   'todo')
) AS v(title, project, type, priority, status)
JOIN projects p ON p.name = v.project
WHERE NOT EXISTS (SELECT 1 FROM tasks)
ON CONFLICT (title, project_id) DO NOTHING;
