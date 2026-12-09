FROM node:24-alpine
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci --ignore-scripts --omit=dev --no-audit --no-fund
COPY mcp.mjs receipt.mjs index.html ui.css ui.mjs locale.mjs ./
USER node
ENV RR_HOST=0.0.0.0 RR_PUBLIC_MODE=stateless PORT=8787
EXPOSE 8787
CMD ["node","mcp.mjs","--http"]
