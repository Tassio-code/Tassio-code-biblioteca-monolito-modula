# Imagem da aplicação (só a API — o PostgreSQL fica em outro container).

# ---- etapa 1: compila o TypeScript ----
FROM node:20-alpine AS build
WORKDIR /codigo
COPY package.json package-lock.json* ./
RUN npm install
COPY tsconfig.json ./
COPY src ./src
COPY tests ./tests
RUN npm run build

# ---- etapa 2: imagem final, só com o necessário para rodar ----
FROM node:20-alpine
WORKDIR /codigo
ENV NODE_ENV=production
COPY package.json package-lock.json* ./
RUN npm install --omit=dev
COPY --from=build /codigo/dist ./dist
EXPOSE 8000
CMD ["node", "dist/src/main.js"]
