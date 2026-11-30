# ADR-004: Tabelas próprias por módulo, em schemas PostgreSQL separados, sem chave estrangeira entre módulos

## Status
Aceita — 2026-11-14

## Contexto
O enunciado exige "cada módulo com tabelas próprias". O banco é um só
(monolito). Era preciso decidir como separar as tabelas e, principalmente, o
que fazer com a relação entre `emprestimos` e `livros`, que pertencem a
módulos diferentes.

Alternativas consideradas:
1. Prefixo no nome da tabela (`acervo_livros`). Funciona, mas a separação é
   só convenção.
2. Um schema PostgreSQL por módulo. Escolhida: a separação aparece no próprio
   banco (`\dn` lista `acervo` e `circulacao`).
3. Um banco por módulo. Descartada: foge do monolito modular e do enunciado.

## Decisão
- Tabelas do `acervo` no schema `acervo`; tabelas da `circulacao` no schema
  `circulacao`. O `main.ts` cria os schemas antes das tabelas.
- Nenhuma chave estrangeira cruza módulos. `circulacao.emprestimos.livro_id`
  é um inteiro simples; a existência do livro é garantida pelo contrato do
  acervo (ADR-003), não pelo banco.
- Chaves estrangeiras dentro do mesmo módulo são permitidas
  (`emprestimos.membro_id -> circulacao.membros.id`).

## Consequências
+ Um módulo nunca lê nem grava tabela do outro; cada um é dono dos seus dados.
+ Separar o banco no futuro (um por módulo) não exige quebrar FKs.
- O banco deixa de garantir a integridade referencial entre livro e
  empréstimo. Apagar um livro com empréstimo ativo passa a ser responsabilidade
  da regra de negócio.
- Consultas que juntam livro e empréstimo (relatórios) exigem duas chamadas,
  uma em cada módulo, em vez de um JOIN.
