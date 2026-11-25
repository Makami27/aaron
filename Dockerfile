# Stage 1: build the React client.
FROM node:24-alpine AS client
WORKDIR /shop
COPY package.json package-lock.json ./
COPY server/package.json server/
COPY client/package.json client/
RUN npm ci
COPY client client
RUN npm run build

# Stage 2: the server, which also serves the built client.
FROM node:24-alpine
WORKDIR /shop
COPY package.json package-lock.json ./
COPY server/package.json server/
COPY client/package.json client/
RUN npm ci --omit=dev --workspace server
COPY server server
COPY --from=client /shop/client/dist client/dist
USER node
CMD ["sh", "-c", "npm run migrate && npm run seed && npm start"]
