# ADR-009: Implementação em TypeScript (Node.js + Fastify + pg), sem ORM

## Status
Aceita — 2026-11-29.

## Contexto
Os requisitos não restringem linguagem nem framework. O código precisa ser
mantido e explicado por quem o escreveu, e a arquitetura (ADRs 001 a 008)
precisa ficar visível no código: contratos, schemas separados, trava de linha,
índice parcial e a transação por requisição.

Alternativas consideradas:
1. TypeScript com ORM (Prisma, Drizzle, TypeORM). Descartada: geração de
   código e migrações adicionam peças que escondem o SQL e não ajudam a
   explicar a arquitetura.
2. Framework HTTP maior, com injeção de dependência própria (NestJS).
   Descartada: o container de IoC esconderia a montagem manual da ADR-006.
3. TypeScript com Fastify e o driver `pg` direto, SQL escrito à mão nos
   repositórios. Escolhida.

## Decisão
Implementar a aplicação em TypeScript (Node.js 20) com Fastify e `pg`:
- dois módulos (`src/acervo`, `src/circulacao`), cada um com `contrato.ts`;
- unidade de trabalho por requisição com os hooks `onRequest`/`onSend` do
  Fastify (abrem `BEGIN` e fecham com `COMMIT` ou `ROLLBACK` conforme o status
  da resposta);
- trava de linha (`SELECT ... FOR UPDATE`) e índice único parcial escritos
  diretamente no SQL dos repositórios e das entidades;
- montagem manual em `src/montagem.ts`; erros de negócio traduzidos em
  404/409 na borda (`main.ts`);
- testes com falsos em memória usando o `node:test` nativo;
- `Dockerfile` em duas etapas (compilar o TypeScript, depois rodar só o
  JavaScript gerado) e `docker-compose.yml` com o Postgres em container próprio.

Sem ORM, cada repositório escreve seu SQL e o DDL de criação das tabelas mora
na entidade de cada módulo (`entidade.ts` / `entidades.ts`), executado ao subir.

## Consequências
+ A equipe mantém e explica o código na linguagem que domina.
+ Sem ORM, o SQL fica visível: `FOR UPDATE`, o índice parcial e os schemas
  aparecem literalmente no código, o que facilita mostrar as ADRs 004 e 008.
+ Zero dependência de teste: `node:test` já vem no Node.
- Validação de entrada limitada ao JSON Schema do Fastify; regras mais ricas
  (formato de ISBN, por exemplo) ficariam a cargo do serviço.
- Sem ORM nem ferramenta de migração, o esquema não evolui sozinho: qualquer
  mudança de tabela exige DDL escrito à mão.
