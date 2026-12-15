FROM node:26.14.0@sha256:7cac8c49096be811e6fd4b965ace0998580f863837b09ad882cc236c461ac48a AS build

# The build fetches the software list; compose builds with the host network, so localhost reaches the API.
ARG API_BASEURL=http://localhost:3000/v1
ENV API_BASEURL=${API_BASEURL}

WORKDIR /app

# corepack is no longer bundled with Node.js >= 25
RUN npm install -g corepack && corepack enable

COPY ./package.json ./pnpm-lock.yaml ./pnpm-workspace.yaml ./
COPY ./client/package.json ./client/
RUN pnpm install --frozen-lockfile
COPY ./client ./client
RUN pnpm scope:client build

FROM nginx:alpine@sha256:7fc0fb4af7bf006aeb31aea88069976060f8f0a0a86b667126742cc17f4e31ae AS runtime
COPY ./client/nginx/nginx.conf /etc/nginx/nginx.conf
COPY --from=build /app/client/dist /usr/share/nginx/html
EXPOSE 8080
