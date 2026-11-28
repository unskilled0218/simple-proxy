FROM node:24-alpine
WORKDIR /app
COPY package*.json ./
RUN npm ci --omit=dev --ignore-scripts && mkdir /data && chown node:node /data
COPY server.js admin.js routes.js ./
COPY public/ public/
USER node
EXPOSE 8443
CMD ["node", "server.js"]
