# ADR-008: Trava de linha e índice único parcial contra empréstimo duplo

## Status
Aceita — 2026-11-26

## Contexto
A ADR-007 garantiu atomicidade dentro de uma requisição, mas não trata
duas requisições simultâneas para o mesmo livro. Sem proteção, as duas
leem `disponivel = true`, as duas passam na regra de negócio e as duas
gravam um empréstimo. A revisão de código em par apontou o problema.

Alternativas consideradas:
1. Controle otimista: coluna de versão no livro e falha ao gravar se a
   versão mudou. Funciona, mas obriga o cliente a repetir a requisição e
   adiciona uma coluna só para isso.
2. Trava na aplicação (lock em memória). Descartada: não sobrevive a mais
   de uma réplica da aplicação.
3. Trava pessimista no banco (`SELECT ... FOR UPDATE`) na linha do livro,
   mais um índice único parcial como última defesa. Escolhida.

## Decisão
- No acervo, `marcarEmprestado` e `marcarDisponivel` leem o livro com
  `buscarParaAtualizar`, que executa `SELECT ... FOR UPDATE`. A verificação
  "está disponível?" acontece **depois** da trava, dentro da transação da
  requisição (ADR-007). Duas requisições para o mesmo livro são
  serializadas pelo PostgreSQL: a segunda espera a primeira confirmar e
  então lê o livro já indisponível, recebendo 409.
- Na circulação, o índice único parcial `um_emprestimo_ativo_por_livro`
  (`livro_id` onde `data_devolucao IS NULL`) impede, no próprio banco, dois
  empréstimos ativos do mesmo livro.
- `main.ts` traduz a violação de unicidade do PostgreSQL (código `23505`) em 409, para que a última defesa
  responda como regra de negócio e não como erro interno.

A mudança ficou no módulo dono do dado (acervo) e no banco; o serviço de
circulação não precisou mudar, porque ele já delega ao contrato a decisão
sobre o estado do livro.

## Consequências
+ Empréstimo duplo deixa de ser possível, mesmo com várias réplicas da
  aplicação, porque a serialização é feita pelo banco.
+ A proteção fica onde o dado mora: no acervo e no esquema, não espalhada
  pelos consumidores.
- A trava segura a linha do livro até o fim da requisição; requisições
  concorrentes para o mesmo livro ficam em fila (aceitável: são poucas e
  curtas).
- Índice parcial é recurso do PostgreSQL; trocar de banco exige revisar
  essa garantia.
