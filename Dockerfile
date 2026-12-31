# Stage 1: Build the app into static assets using NodeJS base image
FROM node:26.15-alpine AS assets
WORKDIR /app
ARG VITE_APP_BASENAME=/
ARG DOCKER_TAG
ENV VITE_APP_VERSION=$DOCKER_TAG

# Copy package.json and package-lock.json/yarn.lock to install dependencies
COPY package.json yarn.lock ./
RUN npm install --global yarn@1.22.22 && yarn install --frozen-lockfile

COPY public ./public
COPY index.html vite.*.mts tsconfig.json ./
COPY src ./src

RUN yarn build




# Stage 2: Serve the app (as built assets) using Nginx
FROM nginx:stable-alpine-slim AS runtime
LABEL maintainer="aula gGmbH <dev@aula.de>"
LABEL org.opencontainers.image.authors="aula gGmbH <dev@aula.de>"
ENV VITE_APP_BASENAME=/

COPY --from=assets /app/build /usr/share/nginx/html

COPY ./nginx.conf /etc/nginx/nginx.conf
COPY ./nginx.default.conf /etc/nginx/conf.d/default.conf

# Replace placeholders for dynamic configuration in served files
COPY ./docker-entrypoint.sh /docker-entrypoint.d/env.sh
RUN dos2unix "/docker-entrypoint.d/env.sh"
RUN chmod +x "/docker-entrypoint.d/env.sh"
# This is an entrypoint script provided by the image, that will invoke any 
#   executable files in the /docker-entrypoint.d/ folder
ENTRYPOINT ["/docker-entrypoint.sh"]

# Start nginx
CMD ["nginx", "-g", "daemon off;"]
