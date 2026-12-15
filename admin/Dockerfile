FROM node:20-alpine AS builder
WORKDIR /app
COPY package*.json ./
RUN npm install
COPY . .

ARG VITE_API_BASE=http://localhost:5000
ARG VITE_API_BASE_PUBLIC=http://localhost:5000/public
ARG VITE_API_SECURE_DOCS=http://localhost:5000/var/secure_docs

ENV VITE_API_BASE=$VITE_API_BASE
ENV VITE_API_BASE_PUBLIC=$VITE_API_BASE_PUBLIC
ENV VITE_API_SECURE_DOCS=$VITE_API_SECURE_DOCS

RUN npm run build

FROM nginx:alpine AS runner
COPY nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=builder /app/dist /usr/share/nginx/html

EXPOSE 80
CMD ["nginx", "-g", "daemon off;"]
