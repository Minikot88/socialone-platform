FROM postgres:17.12-alpine3.24@sha256:077a1443ef005d4b796aff69027438245e61d5eebc7901c1dd8cbad43b88438f
RUN apk add --no-cache --upgrade busybox=1.37.0-r32 busybox-binsh=1.37.0-r32 ssl_client=1.37.0-r32 \
    && rm /usr/local/bin/gosu
# The official entrypoint uses gosu only when launched as root.
USER postgres
