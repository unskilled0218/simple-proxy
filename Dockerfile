FROM node:24-alpine
RUN apk add --no-cache openssl
WORKDIR /app
COPY package*.json ./
RUN npm ci --omit=dev --ignore-scripts && mkdir /data && chown 568:568 /data
COPY src/ src/
USER 568:568
EXPOSE 8443
CMD ["node", "src/server.js"]
