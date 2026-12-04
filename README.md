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

## Dev without Docker

```bash
cd frontend && npm ci && npm run dev          # Vite proxies /api to localhost:8000
cd backend && pip install -r requirements-dev.txt && ruff check . && python -m pytest
```

## CI/CD (`.github/workflows/ci.yml`)

| Trigger | lint (ruff + hadolint) | lint-frontend (eslint + build) | test (MySQL service + migrations + pytest) | build-push to Docker Hub | Slack notify |
| --- | --- | --- | --- | --- | --- |
| pull_request → develop | ✓ | ✓ | ✓ | – | ✓ |
| push → develop/main | ✓ | ✓ | ✓ | ✓ | ✓ |
| workflow_dispatch | ✓ | ✓ | ✓ | ✓ | ✓ |

Repo **secrets**: `CI_MYSQL_USER`, `CI_MYSQL_PASSWORD`, `CI_MYSQL_ROOT_PASSWORD`, `DOCKERHUB_TOKEN`, `SLACK_WEBHOOK_URL`.
Repo **variable**: `DOCKERHUB_USERNAME`. Until it (or the Slack secret) is set, that step is skipped, not failed.
