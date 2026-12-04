import os

# Locally falls back to SQLite; CI sets DATABASE_URL to the MySQL service container.
os.environ.setdefault("DATABASE_URL", "sqlite:///test.db")

from fastapi.testclient import TestClient  # noqa: E402

from app.db import Base, engine  # noqa: E402
from app.main import app  # noqa: E402

Base.metadata.create_all(engine)  # no-op if alembic already migrated
client = TestClient(app)


def test_health():
    assert client.get("/health").json() == {"status": "ok"}


def test_crud():
    created = client.post("/items", json={"title": "learn docker"}).json()
    assert created["done"] is False

    updated = client.put(f"/items/{created['id']}", json={"title": "learn docker", "done": True})
    assert updated.json()["done"] is True

    assert client.delete(f"/items/{created['id']}").status_code == 204
    assert client.delete(f"/items/{created['id']}").status_code == 404
