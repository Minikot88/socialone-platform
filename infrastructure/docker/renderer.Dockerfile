FROM node:24.23.0-bookworm-slim@sha256:f3690d9da7fcdea20facb2f14f08cbd0f6e442164d8b4bae44f11e850597b48f AS build
WORKDIR /frontend
COPY frontend/package.json frontend/pnpm-lock.yaml frontend/pnpm-workspace.yaml ./
RUN npm install --global pnpm@11.25.0 && pnpm install --frozen-lockfile
COPY frontend/index.html frontend/vite.config.ts frontend/tsconfig.json frontend/ssr-server.mjs ./
COPY frontend/public ./public
COPY frontend/src ./src
RUN pnpm build && pnpm build:ssr && pnpm prune --prod

FROM node:24.23.0-alpine3.24@sha256:da569d43a16b0fb87cfd57abdbf55e8bf7175a19683ebca4328bbddb68061a4c
RUN apk add --no-cache --upgrade busybox=1.37.0-r32 busybox-binsh=1.37.0-r32 ssl_client=1.37.0-r32 \
    libcrypto3=3.5.10-r0 libssl3=3.5.10-r0 \
    && rm -rf /usr/local/lib/node_modules /opt/yarn-* \
    && rm -f /usr/local/bin/npm /usr/local/bin/npx /usr/local/bin/yarn /usr/local/bin/yarnpkg /usr/local/bin/corepack
WORKDIR /frontend
COPY --from=build /frontend/node_modules ./node_modules
COPY --from=build /frontend/dist ./dist
COPY --from=build /frontend/dist-server ./dist-server
COPY --from=build /frontend/src/locales ./src/locales
COPY --from=build /frontend/package.json /frontend/ssr-server.mjs ./
USER node
CMD ["node", "ssr-server.mjs"]
