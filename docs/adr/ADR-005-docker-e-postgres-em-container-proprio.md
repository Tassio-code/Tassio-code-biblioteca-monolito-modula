# ADR-005: Execução com Docker Compose e PostgreSQL em container próprio

## Status
Aceita — 2026-11-14

## Contexto
O enunciado exige que o sistema rode com Docker e que o PostgreSQL fique em um
container separado dos demais. O sistema precisa subir igual em qualquer máquina da equipe.

## Decisão
Dois serviços no `docker-compose.yml`:
- `banco`: imagem oficial `postgres:16`, dados em um volume nomeado,
  `healthcheck` com `pg_isready`.
- `app`: imagem construída pelo `Dockerfile` (Node 20, em duas etapas), que só sobe
  depois de o banco responder ao healthcheck (`depends_on: condition:
  service_healthy`). A URL do banco chega por variável de ambiente e usa o
  nome do serviço (`banco`) como host, resolvido pela rede interna do Compose.

As tabelas são criadas com `CREATE TABLE IF NOT EXISTS` ao subir a aplicação.

## Consequências
+ `docker compose up --build` sobe o sistema inteiro em qualquer máquina com
  Docker.
+ A aplicação pode ser reconstruída sem perder dados: eles ficam no volume.
+ Ciclo de vida do banco independente da aplicação.
- Senha e usuário fixos no compose: aceitável para o trabalho, inadequado para
  produção.
- `CREATE TABLE IF NOT EXISTS` não evolui esquema existente; em produção seriam necessárias
  migrações (ex.: node-pg-migrate).
