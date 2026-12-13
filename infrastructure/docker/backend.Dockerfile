FROM ghcr.io/astral-sh/uv:0.13.13@sha256:b22461f453ec935bce4a4c3f81f6a0b108868936a28d19ba268187a561bb27af AS uv
FROM python:3.12.16-alpine3.24@sha256:c5ba3deef00c7758561a0f03c26f44f10589263d40e732b8748e0d1f38f6dd89
COPY --from=uv /uv /usr/local/bin/uv
WORKDIR /workspace
COPY backend/pyproject.toml backend/uv.lock /workspace/backend/
RUN apk add --no-cache --upgrade busybox=1.37.0-r32 busybox-binsh=1.37.0-r32 ssl_client=1.37.0-r32 \
        libcrypto3=3.5.10-r0 libssl3=3.5.10-r0 krb5-libs=1.22.3-r0 sqlite-libs=3.54.1-r0 \
    && uv sync --project /workspace/backend --locked --no-dev --no-progress \
    && addgroup -S -g 10001 socialone \
    && adduser -S -D -H -u 10001 -G socialone socialone
ENV PATH="/workspace/backend/.venv/bin:$PATH" \
    PYTHONPATH="/workspace/backend:/workspace" \
    PYTHONDONTWRITEBYTECODE=1
COPY backend/app /workspace/backend/app
COPY backend/alembic.ini /workspace/backend/
COPY backend/migrations /workspace/backend/migrations
COPY database/scripts /workspace/database/scripts
COPY server.py socialone.py term24.py game_topup.py access.py provider_sync.py provider_payload.py /workspace/
COPY web /workspace/web
USER socialone
