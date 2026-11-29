FROM node:22.14.0-alpine AS builder
WORKDIR /app
COPY package.json package-lock.json* ./
RUN npm ci
COPY tsconfig.json tsconfig.build.json tsconfig.seed.json ./
COPY src ./src
COPY prisma ./prisma
COPY docs ./docs
RUN npm run build

FROM node:22.14.0-alpine
WORKDIR /app
ENV NODE_ENV=production
COPY package.json package-lock.json* ./
RUN npm ci --omit=dev
COPY --from=builder /app/dist ./dist
COPY --from=builder /app/dist-seed ./dist-seed
COPY --from=builder /app/prisma ./prisma
COPY --from=builder /app/docs ./docs
RUN mkdir -p /app/storage/uploads && chown -R node:node /app
USER node
EXPOSE 4001
CMD ["node", "dist/server.js"]
