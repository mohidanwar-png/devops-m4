# ---- Stage 1: build the React app with Node ----
FROM node:22-alpine AS build
WORKDIR /app
# Copy manifests first: `npm ci` re-runs only when dependencies change.
COPY package.json package-lock.json ./
# npm ci = exact versions from the lockfile, fails if it's out of sync with package.json.
RUN npm ci
COPY . .
RUN npm run build

# ---- Stage 2: serve the static build with nginx (no Node, no node_modules) ----
FROM nginx:1.27-alpine
COPY nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build /app/dist /usr/share/nginx/html
EXPOSE 80
