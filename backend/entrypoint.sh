#!/bin/sh
set -e
# Run DB migrations, then hand off to CMD (exec = CMD becomes PID 1 and receives stop signals).
alembic upgrade head
exec "$@"
