FROM redis:8.8.6-alpine@sha256:f2a81bb5cd94f961ba0975cad64f47f2c0bf4efc2b360ce77b5422092b728a73
RUN apk add --no-cache --upgrade busybox=1.37.0-r31 busybox-binsh=1.37.0-r31 ssl_client=1.37.0-r31
USER redis
