# DevOps M4 – Todo app

React (Vite) → Nginx reverse proxy → FastAPI → MySQL 8 (InnoDB), with Alembic migrations and phpMyAdmin.

```
browser ──► frontend (nginx :8080) ──/api──► backend (FastAPI :8000) ──► db (MySQL :3306)
              [frontend network]          [both networks]            [backend network] ◄── phpmyadmin (:8081)
```

## Run locally

```bash
cp .env.example .env            # fill in values; .env is git-ignored
docker compose up -d --build    # build images + start all 4 services
```

| URL | What |
| --- | --- |
| http://localhost:8080 | React app |
| http://localhost:8000/docs | Swagger (backend) |
| http://localhost:8081 | phpMyAdmin (server `db`, user/pass from `.env`) |

Migrations run automatically on backend start (`entrypoint.sh` → `alembic upgrade head`).

```bash
docker compose logs -f backend                                  # follow logs
docker compose exec backend alembic revision --autogenerate -m "add column"   # new migration
docker compose exec backend alembic upgrade head                # apply
docker compose exec backend alembic downgrade -1                # roll back one
docker compose down             # stop + remove containers/networks (data kept)
docker compose down -v          # ...and delete the db volume
```

## Dev without Docker (fastest for coding: hot reload, no rebuilds)

Stop the Docker dev stack first (`docker compose down`) so ports 8000 is free. Uses SQLite, so no MySQL needed.

```powershell
# terminal 1 - backend on http://localhost:8000
cd backend
pip install -r requirements-dev.txt
$env:DATABASE_URL = "sqlite:///dev.db"
alembic upgrade head
uvicorn app.main:app --reload

# terminal 2 - frontend on http://localhost:5173 (Vite proxies /api and /docs to :8000)
cd frontend
npm ci
npm run dev
```

Before pushing: `ruff check .` + `python -m pytest` (backend) and `npm run lint` (frontend) - the same checks CI runs.

## CI/CD (`.github/workflows/ci-cd.yml`)

```
lint ─────────┐
              ├─► test ─► build ─► deploy (main only) ─► notify (Slack, always)
lint-frontend ┘
```

| Trigger | lint + test + build | deploy to staging |
| --- | --- | --- |
| pull_request → main/develop | ✓ (required to merge) | – |
| push → develop (PR merged) | ✓ | – |
| push → main (PR merged) | ✓ | ✓ if all CI jobs pass |
| workflow_dispatch (Actions tab) | ✓ | ✓ only when run from `main` |

`main` and `develop` are protected: no direct pushes, changes go through PRs, and the checks must be green.

Deploy runs on a **self-hosted runner** (a Windows machine with Docker Desktop):
checkout the tested commit → write `.env` from secrets → `docker compose -p devops-m4-staging up -d --build` → health check.
Staging runs next to the dev stack on its own ports (set by the staging variables below): app http://localhost:9080 (Swagger at `/docs`), phpMyAdmin :9081.

| Where | Name | Kind |
| --- | --- | --- |
| Repo | `CI_MYSQL_USER`, `CI_MYSQL_PASSWORD`, `CI_MYSQL_ROOT_PASSWORD` | secrets (CI test DB) |
| Repo | `SLACK_WEBHOOK_URL` | secret (Slack step skipped until set) |
| Repo | `DEPLOY_ENABLED` = `true` | variable (deploy skipped until set) |
| Environment `staging` | `DEPLOY_MYSQL_ROOT_PASSWORD`, `DEPLOY_MYSQL_PASSWORD` | secrets |
| Environment `staging` | `FRONTEND_PORT`=9080, `BACKEND_PORT`=9000, `PMA_PORT`=9081 | variables |

Changing a secret or variable takes effect on the **next deploy** (merge to main, or Actions → CI/CD → Run workflow on `main`).
MySQL reads its passwords only when its volume is first created: to change them, run
`docker compose -p devops-m4-staging down -v` (wipes staging data) and then redeploy.

### Self-hosted runner

Installed in `%USERPROFILE%\actions-runner`. Start it before deploying (Docker Desktop must be running too):

```powershell
cd $HOME\actions-runner; .\run.cmd      # leave this window open; Ctrl+C stops it
```

If the runner is offline, the deploy job waits in the queue until it comes back.
