# DevOps Tasks Board

[![CI](https://github.com/Enraya/devops-tasks-board/actions/workflows/ci.yml/badge.svg)](https://github.com/Enraya/devops-tasks-board/actions/workflows/ci.yml)

Mini-kanban des tâches DevOps et DevSecOps d'un projet. Application 3 tiers (React, Node.js/Express, PostgreSQL) qui suit tout le parcours d'une application cloud-native : développement local, conteneurisation Docker, orchestration Kubernetes, pipeline CI/CD, déploiement sur Render avec une base PostgreSQL managée.

Projet fil rouge du module DevOps, Mastère MAALSI (CESI Montpellier).

![Interface du DevOps Tasks Board](docs/screenshot.png)

| Environnement | Frontend | API |
| --- | --- | --- |
| Local (Docker Compose) | http://localhost:5173 | http://localhost:3000 |
| Kubernetes (Minikube) | `minikube service frontend-service` | via le front (`/api`) |
| Render | https://devops-tasks-board-ah7m.onrender.com | https://devops-tasks-board-api-8xnw.onrender.com |

> Les URLs Render sont celles attribuées par le Blueprint. Le service gratuit de l'API s'endort après 15 minutes sans trafic : le premier appel peut prendre jusqu'à une minute.

## Sommaire

1. [Fonctionnalités](#fonctionnalités)
2. [Architecture](#architecture)
3. [Structure du dépôt](#structure-du-dépôt)
4. [Lancement local](#lancement-local-docker-compose)
5. [Lancement Kubernetes](#lancement-kubernetes-minikube)
6. [Pipeline CI/CD](#pipeline-cicd)
7. [Déploiement Render](#déploiement-render)
8. [Restauration de la base](#restauration-de-la-base)
9. [API](#api)
10. [Choix techniques](#choix-techniques)

## Fonctionnalités

- Kanban en trois colonnes (À faire, En cours, Terminé), déplacement par glisser-déposer ou par boutons accessibles au clavier.
- Ajout d'une tâche avec projet, type et priorité, persistée dans PostgreSQL.
- Filtres par projet, par type et par recherche ; tri par date, priorité, XP ou titre.
- Progression façon jeu idle : chaque tâche terminée rapporte de l'XP selon sa priorité (10, 30 ou 50), 100 XP font un niveau, les niveaux débloquent un rang de D à S.
- Identité visuelle « planche de manga » en thème sombre : colonnes en cases, onomatopées en katakana, tampon 済 (« terminé ») sur les tâches bouclées.
- Responsive, focus clavier visible, animations désactivées si le système demande moins de mouvement.

## Architecture

```mermaid
flowchart LR
    U([Navigateur])

    subgraph Front["Tier présentation"]
        F["Frontend React + Vite<br/>servi par Nginx"]
    end
    subgraph Back["Tier applicatif"]
        B["API Node.js / Express<br/>/tasks /projects /stats /health /ready"]
    end
    subgraph Data["Tier données"]
        D[("PostgreSQL 15<br/>projects, tasks")]
    end

    U -->|HTTP| F
    F -->|"/api (reverse proxy Nginx)<br/>ou VITE_API_URL sur Render"| B
    B -->|"SQL paramétré (pg)"| D
```

Le même code tourne dans trois environnements. Seule la configuration change, toujours par variables d'environnement :

```mermaid
flowchart TB
    subgraph Local["Local : Docker Compose"]
        direction LR
        lf["frontend :5173"] --> lb["backend :3000"] --> ld[("db :5432<br/>volume pgdata")]
    end
    subgraph K8s["Kubernetes : Minikube"]
        direction LR
        ks["frontend-service<br/>NodePort 30080"] --> kf["frontend x2"]
        kf --> kbs["backend-service"] --> kb["backend x2<br/>liveness /health<br/>readiness /ready"]
        kb --> kps["postgres-service"] --> kp[("postgres + PVC")]
        cm["ConfigMap app-config"] -.-> kf
        cm -.-> kb
        sec["Secret db-secret"] -.-> kb
        sec -.-> kp
    end
    subgraph Render["Cloud : Render"]
        direction LR
        rs["Static Site<br/>devops-tasks-board"] -->|HTTPS| rw["Web Service<br/>devops-tasks-board-api"]
        rw --> rd[("PostgreSQL managée<br/>offre gratuite")]
    end
```

| Variable | Rôle | Local | Kubernetes | Render |
| --- | --- | --- | --- | --- |
| `DATABASE_URL` | Connexion PostgreSQL | docker-compose | Secret `db-secret` | `fromDatabase` du Blueprint |
| `PORT` | Port de l'API | 3000 | ConfigMap | fourni par Render |
| `API_URL` | Cible du proxy Nginx | `http://backend:3000` | ConfigMap | non utilisé |
| `VITE_API_URL` | URL de l'API dans le front (build) | vide (`/api`) | vide (`/api`) | URL publique de l'API |
| `DATABASE_SSL` | Forcer ou couper TLS | déduit de l'URL | déduit de l'URL | déduit de l'URL |

## Structure du dépôt

```
devops-tasks-board
├── backend/                  API Express
│   ├── src/                  app.js (routes), repository.js (SQL), game.js (XP), config.js
│   ├── test/                 tests node:test + supertest (sans base)
│   ├── scripts/bootstrap-db.js
│   └── Dockerfile
├── frontend/                 React + Vite
│   ├── src/                  App.jsx, components/, board.js (filtres, tri), api.js
│   ├── nginx.conf.template   proxy /api et en-têtes de sécurité
│   └── Dockerfile            build multi-étapes, Nginx non-root
├── infra/
│   ├── docker/docker-compose.yml
│   ├── k8s/                  Deployments, Services, ConfigMaps, Secret, PVC
│   └── db/                   init_db.sql, bootstrap_db.sh
├── .github/workflows/ci.yml  pipeline GitHub Actions
├── .gitlab-ci.yml            pipeline équivalent GitLab
├── render.yaml               Blueprint Render
├── local-start.sh            lancement local
└── K8S-start.sh              lancement Kubernetes
```

## Lancement local (Docker Compose)

Prérequis : Docker Desktop démarré. Sous Windows, lancer les scripts depuis Git Bash.

```bash
./local-start.sh            # build, démarrage, attente de l'API, affichage des URLs
./local-start.sh --reset    # repart d'une base vide (données de démo rejouées)
./local-start.sh --stop     # arrêt
```

Équivalent manuel, comme dans l'énoncé :

```bash
cd infra/docker
docker compose up --build
```

Au premier démarrage, PostgreSQL exécute `infra/db/init_db.sql` (monté dans `docker-entrypoint-initdb.d`) : 4 projets et 12 tâches de démonstration. Les données sont conservées dans le volume `pgdata`.

Développement sans Docker pour le code (base seule dans Docker) :

```bash
docker compose -f infra/docker/docker-compose.yml up -d db
cd backend && npm install && DATABASE_URL=postgres://devops:devops@localhost:5432/tasksdb npm run dev
cd frontend && npm install && npm run dev   # Vite relaie /api vers localhost:3000
```

## Lancement Kubernetes (Minikube)

Prérequis : Docker Desktop, kubectl, Minikube.

```bash
./K8S-start.sh             # déploie puis ouvre le front
./K8S-start.sh --no-open   # déploie sans ouvrir le navigateur
./K8S-start.sh --delete    # supprime les ressources
```

Le script reprend les étapes de l'énoncé :

```bash
minikube start --driver=docker --container-runtime=docker
eval $(minikube docker-env)                 # le docker local pointe vers celui de Minikube
docker build -t tasks/backend:1.0 ./backend
docker build -t tasks/frontend:1.0 ./frontend
kubectl apply -f infra/k8s
kubectl get pods
kubectl get svc
minikube service frontend-service
```

Points clés des manifests (`infra/k8s`) :

- **Deployments** : 2 réplicas pour le front et l'API, 1 pour Postgres (stratégie `Recreate` pour ne jamais avoir deux Postgres sur le même volume).
- **Services** : `frontend-service` en NodePort (30080), `backend-service` et `postgres-service` en ClusterIP, donc invisibles hors du cluster.
- **ConfigMap `app-config`** : `API_URL`, `PORT`, hôte, port et nom de la base (sans identifiants).
- **Secret `db-secret`** : utilisateur, mot de passe et `DATABASE_URL` complète. Les valeurs versionnées sont des valeurs de développement pour Minikube.
- **Probes** : liveness `/health` (le processus répond) et readiness `/ready` (la base répond). Si Postgres tombe, les pods API sortent du Service sans être redémarrés en boucle.
- **Sécurité** : conteneurs non-root, élévation de privilèges interdite, système de fichiers en lecture seule pour l'API, requests et limits CPU/mémoire.
- **Données** : PVC de 1 Gi ; le script SQL est monté depuis la ConfigMap `db-init-sql`, générée par `K8S-start.sh` à partir de `infra/db/init_db.sql`.

> Avec le pilote Docker (Windows, macOS), `minikube service` ouvre un tunnel : garder le terminal ouvert pendant l'utilisation.

## Pipeline CI/CD

```mermaid
flowchart LR
    P["git push / pull request<br/>sur main"] --> GA{{GitHub Actions}}
    GA --> L["lint_backend<br/>ESLint"]
    GA --> T["test_backend<br/>24 tests + Postgres réel<br/>+ smoke test API"]
    GA --> FB["build_frontend<br/>oxlint, Vitest, vite build"]
    GA --> SA["security_audit<br/>npm audit"]
    GA --> K["validate_k8s<br/>kubeconform"]
    L & T & FB --> DI["build_docker_images<br/>push GHCR sur main"]
    L & T & FB & SA & K & DI --> OK{Tous verts ?}
    OK -->|oui| R["Render redéploie<br/>API + front"]
    OK -->|non| X["Pas de déploiement"]
```

- `.github/workflows/ci.yml` tourne à chaque push et pull request sur `main`.
- `test_backend` démarre un vrai PostgreSQL : il rejoue deux fois `init_db.sql` (idempotence), lance l'API et teste `/ready`, `GET /tasks` et `POST /tasks`.
- Sur `main`, les images sont publiées sur GitHub Container Registry (`ghcr.io/enraya/devops-tasks-board-backend` et `-frontend`).
- Les services Render sont en `autoDeployTrigger: checksPass` : Render attend la fin de la CI du commit et ne déploie que si tous les jobs sont verts. Un push sur `main` met donc à jour le front et l'API automatiquement, jamais avec un commit cassé.
- `.gitlab-ci.yml` reprend les jobs de l'énoncé (`lint_backend`, `test_backend`, `build_frontend`, `build_docker_images`) pour un miroir GitLab.

Workflow Git : une branche par étape (`feature/j1-...` à `feature/j4-...`), commits au format Conventional Commits, fusion dans `main` par pull request, un tag par jalon (`v0.1.0` à `v1.0.0`).

## Déploiement Render

Le fichier `render.yaml` décrit toute l'infrastructure (Infrastructure as Code).

1. Sur [dashboard.render.com](https://dashboard.render.com), **New > Blueprint**, puis choisir le dépôt `devops-tasks-board`.
2. Render lit `render.yaml` et crée :
   - la base **devops-tasks-board-db** (PostgreSQL gratuite, Francfort) ;
   - le Web Service **devops-tasks-board-api** : `npm ci`, puis `npm run db:bootstrap && npm start`. Le schéma et les données de démo sont créés au démarrage. `DATABASE_URL` vient de la base par `fromDatabase` ; le port est fourni par Render (`PORT`) ; le health check porte sur `/ready` ;
   - le Static Site **devops-tasks-board** : `npm run build`, publication de `dist/`. `VITE_API_URL` reçoit l'URL publique de l'API.
3. Valider avec **Apply**. Les déploiements suivants partent seuls après chaque push vert sur `main`.

Configuration manuelle équivalente (sans Blueprint) :

| Service | Réglage |
| --- | --- |
| Base | New > Postgres, offre Free, puis copier l'**Internal Database URL** |
| API | New > Web Service, Root Directory `backend`, Build `npm ci --omit=dev`, Start `npm run db:bootstrap && npm start`, variable `DATABASE_URL` |
| Front | New > Static Site, Root Directory `frontend`, Build `npm ci && npm run build`, Publish `dist`, variable `VITE_API_URL=https://<api>.onrender.com`, règle de réécriture `/*` vers `/index.html` |

## Restauration de la base

La base PostgreSQL gratuite de Render expire au bout de 30 jours. Deux scripts rejouent `infra/db/init_db.sql`, qui est idempotent (`CREATE TABLE IF NOT EXISTS`, données de démo insérées seulement si la table est vide) :

- `infra/db/bootstrap_db.sh` : version Bash, utilise `psql` ou, à défaut, l'image Docker `postgres:15-alpine` ;
- `npm run db:bootstrap` (dans `backend/`) : version Node, sans `psql`, lancée aussi au démarrage de l'API sur Render.

Procédure en cas d'expiration :

1. Render : **New > Postgres** (offre Free, région Francfort), ou relancer la synchronisation du Blueprint qui recrée la base `devops-tasks-board-db`.
2. Mettre à jour `DATABASE_URL` du service API avec l'**Internal Database URL** de la nouvelle base (automatique avec le Blueprint).
3. Redéployer l'API (**Manual Deploy > Deploy latest commit**). Au démarrage, `npm run db:bootstrap` recrée le schéma et les données.
4. Pour exécuter le script à la main depuis un poste, avec l'**External Database URL** :

   ```bash
   export DATABASE_URL='postgres://devops:...@dpg-xxxx-a.frankfurt-postgres.render.com/tasksdb'
   ./infra/db/bootstrap_db.sh https://devops-tasks-board-api-8xnw.onrender.com
   ```

5. Vérifier : `https://devops-tasks-board-api-8xnw.onrender.com/tasks` renvoie les tâches, le front les affiche.

## API

| Méthode | Route | Description |
| --- | --- | --- |
| GET | `/tasks` | Liste des tâches (`?projectId=` pour filtrer), avec l'XP de chacune |
| POST | `/tasks` | Crée une tâche : `title` obligatoire, `projectId`, `type`, `priority`, `status` facultatifs |
| PATCH | `/tasks/:id` | Change le statut : `{ "status": "todo" \| "doing" \| "done" }` |
| DELETE | `/tasks/:id` | Supprime une tâche |
| GET | `/projects` | Liste des projets avec leur progression (XP, niveau, rang) |
| GET | `/stats` | Progression globale du board |
| GET | `/health` | Liveness : le processus répond |
| GET | `/ready` | Readiness : la base répond (503 sinon) |

```bash
curl -X POST http://localhost:3000/tasks \
  -H "Content-Type: application/json" \
  -d '{"title":"Ajouter un scan SAST","projectId":3,"type":"securite","priority":"haute"}'
```

## Choix techniques

| Choix | Pourquoi |
| --- | --- |
| Express 5 avec dépôt de données injecté | Les routes sont testées sans base (faux dépôt en mémoire), la CI reste rapide ; les erreurs async remontent seules au middleware d'erreur. |
| SQL paramétré avec `pg`, sans ORM | Schéma petit et lisible ; les requêtes `$1, $2` empêchent l'injection SQL. |
| `/health` séparé de `/ready` | Une coupure de la base ne doit pas faire redémarrer l'API en boucle : elle la retire seulement du trafic. |
| Nginx en reverse proxy de `/api` | Le front et l'API partagent la même origine en local et sur Kubernetes : pas de CORS, une seule URL exposée. |
| Images `alpine`, utilisateurs non-root, build multi-étapes | Images légères, surface d'attaque réduite, aucun outil de build dans l'image finale du front. |
| Script SQL idempotent, source unique | Le même `init_db.sql` sert à docker-compose, Kubernetes, la CI et Render. |
| Déploiement Render `checksPass` | Le critère « push sur main, pipeline, mise à jour Render » est garanti sans secret à gérer, et jamais avec un commit cassé. |
| Secret Kubernetes versionné avec des valeurs de dev | Simple pour Minikube ; en production on passerait par Sealed Secrets, Vault ou les variables du fournisseur cloud. |

## Tests

```bash
cd backend && npm run lint && npm test     # 24 tests : API, sondes, XP, détection TLS
cd frontend && npm run lint && npm test    # 4 tests : filtres, tri, colonnes
```
