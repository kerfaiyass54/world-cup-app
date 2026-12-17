FROM node:22-alpine AS build
WORKDIR /app
COPY package*.json ./
RUN npm ci
COPY . .
RUN npm run build

FROM nginxinc/nginx-unprivileged:1.27-alpine
USER root
COPY --from=build /app/dist/wc-app-front/browser /usr/share/nginx/html
RUN printf '%s\n' 'server {' '  listen 8080;' '  server_name _;' '  root /usr/share/nginx/html;' '  index index.html;' '  location / {' '    try_files $uri $uri/ /index.html;' '  }' '}' > /etc/nginx/conf.d/default.conf
USER 101
EXPOSE 8080
