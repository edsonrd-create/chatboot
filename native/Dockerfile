FROM node:22-alpine
WORKDIR /app
COPY package.json ./
RUN apk add --no-cache ffmpeg && npm install --omit=dev --no-audit --no-fund && npm cache clean --force
COPY src ./src
COPY public ./public
COPY config ./config
COPY test ./test
# Bloqueia publicação se qualquer regressão do bot falhar.
RUN npm test
ENV NODE_ENV=production HOST=0.0.0.0 PORT=8080 DATA_FILE=/app/data/state.json
RUN chown root:node /app && chmod g+rx /app && \
    chown -R root:node /app/src /app/public /app/config /app/test /app/package.json && \
    chmod -R g+rX /app/src /app/public /app/config /app/test /app/package.json && \
    mkdir -p /app/data && chown node:node /app/data && chmod 700 /app/data
EXPOSE 8080
USER node
CMD ["node","src/server.mjs"]
