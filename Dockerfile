FROM node:24-alpine
WORKDIR /app
COPY package*.json ./
RUN npm ci --omit=dev --ignore-scripts && mkdir /data && chown node:node /data
COPY src/ src/
USER node
EXPOSE 8443
CMD ["node", "src/server.js"]
