FROM node:22-bookworm-slim
WORKDIR /app
ENV NODE_ENV=production DATA_DIR=/data PORT=3000
COPY package.json package-lock.json ./
RUN npm ci --omit=dev
COPY server.js ./
COPY server ./server
COPY db ./db
COPY scripts ./scripts
COPY public ./public
# Բազան և նկարները՝ մշտական սկավառակի վրա (/data)
RUN mkdir -p /data
EXPOSE 3000
CMD ["node", "server.js"]
