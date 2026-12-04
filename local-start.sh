#!/usr/bin/env bash
# Lance la pile complète en local avec Docker Compose et vérifie qu'elle répond.
# Usage : ./local-start.sh          (build + démarrage)
#         ./local-start.sh --reset  (repart d'une base vide, données de démo rejouées)
#         ./local-start.sh --stop   (arrêt)
set -euo pipefail

cd "$(dirname "$0")"
COMPOSE="docker compose -f infra/docker/docker-compose.yml"

case "${1:-}" in
  --stop)
    $COMPOSE down
    exit 0
    ;;
  --reset)
    echo "Suppression du volume PostgreSQL..."
    $COMPOSE down -v
    ;;
esac

command -v docker >/dev/null || { echo "Docker est introuvable."; exit 1; }
docker info >/dev/null 2>&1 || { echo "Le démon Docker ne répond pas : lance Docker Desktop."; exit 1; }

echo "Build et démarrage des conteneurs (db, backend, frontend)..."
$COMPOSE up --build -d

echo -n "Attente de l'API"
for _ in $(seq 1 30); do
  if curl -fs http://localhost:3000/ready >/dev/null 2>&1; then
    echo " : prête."
    break
  fi
  echo -n "."
  sleep 2
done

curl -fs http://localhost:3000/ready >/dev/null || { echo; echo "L'API ne répond pas. Logs :"; $COMPOSE logs --tail=30 backend; exit 1; }

TASKS=$(curl -fs http://localhost:3000/tasks | grep -o '"id"' | wc -l | tr -d ' ')
echo
echo "DevOps Tasks Board est lancé :"
echo "  Frontend : http://localhost:5173"
echo "  API      : http://localhost:3000/tasks  ($TASKS tâches en base)"
echo "  Santé    : http://localhost:3000/health"
echo
echo "Logs : $COMPOSE logs -f    |    Arrêt : ./local-start.sh --stop"
