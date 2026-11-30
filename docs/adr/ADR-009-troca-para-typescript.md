# ADR-009: Implementação em TypeScript (Node.js + Fastify + pg) no lugar de Python

## Status
Aceita — 2026-11-29. As decisões das ADRs 001 a 008 permanecem válidas e foram
preservadas na nova implementação; nelas, apenas os nomes de arquivos e de
funções foram atualizados para a implementação atual, sem mudar o conteúdo
da decisão.

## Contexto
As primeiras versões foram escritas em Python (FastAPI + SQLAlchemy). A equipe
domina mais TypeScript, e o código precisa ser mantido e explicado por quem o
escreveu; os requisitos não restringem linguagem. A troca foi feita perto da
entrega, o que é um risco assumido e registrado aqui.

Alternativas consideradas:
1. Manter Python. Código já revisado três vezes; menor risco técnico, porém
   menor domínio da linguagem pela equipe.
2. TypeScript com ORM (Prisma, Drizzle, TypeORM). Descartada: geração de
   código e migrações adicionam peças que não ajudam a explicar a arquitetura.
3. TypeScript com Fastify e o driver `pg` direto, SQL escrito à mão nos
   repositórios. Escolhida.

## Decisão
Reescrever a aplicação em TypeScript mantendo exatamente a mesma arquitetura:
- mesmos dois módulos (`src/acervo`, `src/circulacao`), cada um com `contrato.ts`;
- mesma unidade de trabalho por requisição (hooks `onRequest`/`onSend` do Fastify
  abrem `BEGIN` e fecham com `COMMIT` ou `ROLLBACK` conforme o status da resposta);
- mesma trava de linha (`SELECT ... FOR UPDATE`) e mesmo índice único parcial;
- mesma montagem manual (`src/montagem.ts`), mesmos erros de negócio traduzidos
  em 404/409 na borda;
- mesmos testes com falsos em memória, agora com o `node:test` nativo;
- mesmo `docker-compose.yml`; o `Dockerfile` passa a ter duas etapas
  (compilar o TypeScript, depois rodar só o JavaScript gerado).

Sem ORM, cada repositório escreve seu SQL e o DDL de criação das tabelas mora
na entidade de cada módulo (`entidade.ts` / `entidades.ts`), executado ao subir.

## Consequências
+ A equipe mantém e explica o código na linguagem que domina.
+ Sem ORM, o SQL fica visível: `FOR UPDATE`, o índice parcial e os schemas
  aparecem literalmente no código, o que facilita mostrar as ADRs 004 e 008.
+ Zero dependência de teste: `node:test` já vem no Node.
- Validação de entrada mais simples que a do Pydantic (JSON Schema do Fastify).
- Código reescrito perto da entrega: passou pela compilação e pelos testes
  unitários, mas teve menos tempo de revisão em par que a versão anterior.
- A versão Python fica no histórico do repositório como referência.
