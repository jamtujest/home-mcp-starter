FROM node:24-alpine

WORKDIR /app

COPY package.json package-lock.json ./
RUN npm ci --omit=dev

COPY . .

ARG APP_COMMIT_SHA=unknown

ENV NODE_ENV=production
ENV PORT=4040
ENV APP_COMMIT_SHA=$APP_COMMIT_SHA

EXPOSE 4040

CMD ["node", "index.ts"]
