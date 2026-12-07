FROM node:22-slim
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci --omit=dev
COPY . .
ENV NODE_ENV=production PORT=3000 DB_PATH=/data/terplaunch.db
# Keep the database on a persistent disk mounted at /data (docker run -v ..., or a Railway volume).
EXPOSE 3000
CMD ["node", "--no-warnings", "server/index.js"]
