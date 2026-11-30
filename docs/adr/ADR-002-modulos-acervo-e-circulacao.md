# ADR-002: Dois módulos — Acervo e Circulação

## Status
Aceita — 2026-11-14

## Contexto
Era preciso definir quais seriam os módulos (componentes lógicos de topo).
A decomposição foi feita pela abordagem Actor/Action (ver
`docs/componentes-logicos.md`): os atores são o bibliotecário, o membro e o
próprio sistema. As ações se agruparam em duas áreas de negócio claramente
distintas: cuidar do que a biblioteca possui, e cuidar do que sai e volta.

Foi evitado o Entity Trap: criar um módulo por entidade (`Livro`, `Membro`,
`Emprestimo`) geraria componentes-lixeira com nomes como "LivroManager", que
não dizem o que fazem.

Alternativa considerada: três módulos (acervo, membros, emprestimos). Foi
descartada porque "membro" e "empréstimo" mudam pelo mesmo motivo e pelo mesmo
ator (quem opera o balcão); separá-los só aumentaria a comunicação entre
módulos sem ganho de coesão.

## Decisão
- `acervo` — responsável por manter o catálogo de livros e o estado de
  disponibilidade de cada um. Entidade: `Livro`.
- `circulacao` — responsável por cadastrar membros e registrar empréstimos e
  devoluções. Entidades: `Membro`, `Emprestimo`.

Declaração de responsabilidade de cada módulo (sem conjunções):
- Acervo: "Mantém o catálogo de livros e a disponibilidade de cada exemplar."
- Circulação: "Registra a saída e a volta de livros para membros cadastrados."

## Consequências
+ Cada módulo responde a um motivo de mudança: catálogo de um lado, política
  de empréstimo do outro.
+ Dois módulos é o mínimo que ainda exige comunicação entre módulos, o que
  permite demonstrar o contrato público.
- `circulacao` depende de `acervo` (CE = 1); `acervo` tem CA = 1. A
  dependência é em um sentido só, de propósito.
- Se um dia houver reservas ou multas, será preciso decidir se entram em
  `circulacao` ou viram um terceiro módulo (nova ADR).
