#!/usr/bin/env bash
# Déploie le DevOps Tasks Board sur Minikube.
# Usage : ./K8S-start.sh            (déploie puis ouvre le front)
#         ./K8S-start.sh --no-open  (déploie sans ouvrir le navigateur)
#         ./K8S-start.sh --delete   (supprime les ressources du cluster)
set -euo pipefail

cd "$(dirname "$0")"
K8S_DIR=infra/k8s

# Sous Windows (Git Bash), minikube s'installe hors du PATH par défaut.
[ -d "/c/Program Files/Kubernetes/Minikube" ] && export PATH="$PATH:/c/Program Files/Kubernetes/Minikube"

for tool in docker kubectl minikube; do
  command -v "$tool" >/dev/null || { echo "$tool est introuvable."; exit 1; }
done

if [ "${1:-}" = "--delete" ]; then
  kubectl delete -f "$K8S_DIR" --ignore-not-found
  exit 0
fi

# 1. Cluster démarré (runtime Docker obligatoire pour minikube docker-env)
if ! minikube status >/dev/null 2>&1; then
  echo "Démarrage de Minikube..."
  minikube start --driver=docker --container-runtime=docker
fi

# 2. Les images sont construites directement dans le démon Docker de Minikube :
#    pas besoin de registre, d'où imagePullPolicy: Never dans les Deployments.
echo "Build des images dans Minikube..."
eval "$(minikube docker-env --shell bash)"
docker build -q -t tasks/backend:1.0 ./backend
docker build -q -t tasks/frontend:1.0 ./frontend

# 3. ConfigMap du script SQL, régénérée depuis la source unique infra/db/init_db.sql
kubectl create configmap db-init-sql \
  --from-file=init_db.sql=infra/db/init_db.sql \
  --dry-run=client -o yaml > "$K8S_DIR/db-init-configmap.yaml"

# 4. Déploiement de tous les manifests
kubectl apply -f "$K8S_DIR"

# Les images ont le même tag : on force le redémarrage pour prendre le dernier build.
kubectl rollout restart deployment/backend deployment/frontend >/dev/null

echo "Attente des pods..."
kubectl rollout status deployment/postgres --timeout=180s
kubectl rollout status deployment/backend --timeout=180s
kubectl rollout status deployment/frontend --timeout=180s

echo
kubectl get pods -o wide
kubectl get svc

echo
echo "Test de l'API depuis le cluster :"
kubectl run api-check --rm -i --restart=Never --image=busybox:1.37 --quiet -- \
  wget -qO- http://backend-service:3000/ready || true
echo

if [ "${1:-}" = "--no-open" ]; then
  echo "Front : minikube service frontend-service"
else
  # Avec le pilote Docker (Windows, macOS), cette commande ouvre un tunnel :
  # garder le terminal ouvert tant que l'application est utilisée.
  minikube service frontend-service
fi
