#!/usr/bin/env bash
# Restauration / initialisation de la base : rejoue infra/db/init_db.sql sur $DATABASE_URL.
# Cas d'usage principal : la base gratuite Render a expiré (30 jours), on en recrée une.
#
# Usage :
#   export DATABASE_URL='postgres://user:pwd@host/db'   # URL EXTERNE de la base Render
#   ./infra/db/bootstrap_db.sh [URL_API_POUR_VERIFICATION]
#
# Exemple complet :
#   ./infra/db/bootstrap_db.sh https://devops-tasks-board-api.onrender.com
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/../.." && pwd)"
SQL_FILE="infra/db/init_db.sql"
API_URL="${1:-}"

if [ -z "${DATABASE_URL:-}" ]; then
  echo "DATABASE_URL n'est pas définie."
  echo "Render : Dashboard > base > Connect > External Database URL, puis :"
  echo "  export DATABASE_URL='postgres://...'"
  exit 1
fi

# Les bases Render n'acceptent que des connexions TLS depuis l'extérieur.
URL="$DATABASE_URL"
if [[ "$URL" == *".render.com"* && "$URL" != *"sslmode="* ]]; then
  [[ "$URL" == *"?"* ]] && URL="${URL}&sslmode=require" || URL="${URL}?sslmode=require"
fi

cd "$ROOT"
echo "Application de $SQL_FILE..."
if command -v psql >/dev/null 2>&1; then
  psql "$URL" -v ON_ERROR_STOP=1 -f "$SQL_FILE"
  COUNT_CMD=(psql "$URL" -tAc)
else
  # Pas de psql installé : on utilise celui de l'image officielle PostgreSQL.
  echo "(psql absent : utilisation de l'image Docker postgres:15-alpine)"
  docker run --rm -i postgres:15-alpine psql "$URL" -v ON_ERROR_STOP=1 < "$SQL_FILE"
  COUNT_CMD=(docker run --rm postgres:15-alpine psql "$URL" -tAc)
fi

echo
echo "Contenu de la base :"
"${COUNT_CMD[@]}" "SELECT 'projets : ' || COUNT(*) FROM projects UNION ALL SELECT 'tâches  : ' || COUNT(*) FROM tasks;"

if [ -n "$API_URL" ]; then
  echo
  echo "Vérification de l'API ($API_URL/tasks)..."
  if curl -fs --max-time 90 "$API_URL/tasks" | grep -q '"title"'; then
    echo "OK : l'API renvoie les tâches."
  else
    echo "L'API ne renvoie pas encore de tâches (service endormi ou en redéploiement ?)."
    exit 1
  fi
fi
