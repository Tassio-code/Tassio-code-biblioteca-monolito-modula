# ADR-007: Uma unidade de trabalho (transação) por requisição

## Status
Aceita — 2026-11-18

## Contexto
Na primeira versão, cada gravação dos repositórios fazia `commit`. O fluxo
de empréstimo grava em dois módulos: o acervo marca o livro como
indisponível e a circulação grava o empréstimo. Se a segunda gravação
falhasse, o livro ficava marcado sem empréstimo correspondente: um estado
inconsistente que nenhuma regra de negócio consegue explicar. A revisão de
código em par apontou o problema antes da entrega.

Alternativas consideradas:
1. Manter commit por operação e compensar manualmente em caso de erro
   (desmarcar o livro). Descartada: espalha lógica de compensação e ainda
   falha se a compensação falhar.
2. Transação explícita dentro de cada método de serviço. Descartada: o
   serviço passaria a conhecer sessão e transação, que são detalhe de
   infraestrutura.
3. Unidade de trabalho no escopo da requisição. Escolhida.

## Decisão
Os repositórios não fazem `COMMIT`; apenas executam SQL na conexão que
recebem. Em `infra/unidadeDeTrabalho.ts`, o hook `onRequest` pega uma conexão
do pool e abre `BEGIN`; o hook `onSend` faz `COMMIT` se a resposta for de
sucesso e `ROLLBACK` caso contrário, e devolve a conexão ao pool. Como a
montagem cria todos os repositórios da requisição sobre essa mesma conexão,
os repositórios do acervo e da circulação compartilham a transação, que
atravessa a fronteira dos módulos.

## Consequências
+ Ou as duas gravações do empréstimo entram, ou nenhuma. Sem estado
  intermediário inconsistente.
+ Serviços e repositórios continuam sem saber de transação; a decisão mora
  em um único lugar da infraestrutura.
+ Mostra um ganho concreto do monolito modular sobre serviços distribuídos:
  consistência entre módulos com uma transação local, sem saga.
- Uma requisição longa segura a transação aberta até o fim.
- Se um dia o acervo virar serviço separado, essa garantia desaparece e será
  preciso compensação ou saga (nova ADR).
