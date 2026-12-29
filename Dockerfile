FROM node:24-alpine
WORKDIR /app
COPY --chown=node:node api/*.mjs ./api/
COPY --chown=node:node assets ./assets/
COPY --chown=node:node index.html privacidade.html jreis-logo-completo-claro.svg ./
RUN mkdir -p /data && chown node:node /data
USER node
ENV PORT=8787
ENV AI_BUDGET_DB=/data/budget.sqlite
EXPOSE 8787
CMD ["node","api/server.mjs"]
