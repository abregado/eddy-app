# Built from the root of the repo: docker build -t eddy .
FROM node:26.15.1-alpine
WORKDIR /app
COPY server/package.json server/
COPY server/src/ server/src/
COPY web/ web/

# owner/name of the GitHub repo, for the "Check for updates" button
ARG REPOSITORY=""
ENV NODE_ENV=production EDDY_DATA=/data EDDY_REPOSITORY=$REPOSITORY
EXPOSE 8080
# Healthy means that the data is open. If it is not, the page of the server says why.
HEALTHCHECK --interval=60s --timeout=5s --start-period=30s --start-interval=2s \
  CMD ["node", "-e", "fetch('http://127.0.0.1:8080/api/status').then((r) => process.exit(r.ok ? 0 : 1), () => process.exit(1))"]
CMD ["node", "server/src/main.js"]
