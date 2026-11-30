# ADR-003: Comunicação entre módulos somente pelo contrato público

## Status
Aceita — 2026-11-14

## Contexto
O módulo `circulacao` precisa saber se um livro existe e se está disponível, e
precisa mudar esse estado ao emprestar e ao devolver. Em um monolito, qualquer
classe de qualquer módulo está "a um import de distância", o que é conveniente
demais e leva ao Big Ball of Mud.

Alternativas consideradas:
1. Ponto a ponto direto: `circulacao` importa `acervo.servico` ou
   `acervo.entidades`. Descartada: acopla ao interior do outro módulo.
2. Mediador central entre os módulos. Descartada: para dois módulos, só
   adiciona uma peça; o acoplamento muda de dono, não diminui.
3. Ponto a ponto por contrato (interface + DTO). Escolhida.

## Decisão
Cada módulo expõe um único arquivo público, `contrato.ts`, com uma interface
(`ContratoDoAcervo`) e objetos de transporte simples (`LivroResumo`). Esse é o único arquivo que outro módulo pode importar.

O serviço do módulo provedor implementa o contrato
(`class ServicoDoAcervo implements ContratoDoAcervo`); o módulo consumidor recebe o contrato
pelo construtor, tipado como a abstração (DIP). A montagem concreta acontece
só em `src/montagem.ts`.

A regra é verificada em revisão de código: a única importação permitida entre
módulos é a do arquivo `contrato`.

## Consequências
+ `circulacao` não conhece a tabela, o SQL nem as classes do acervo;
  só a abstração. O acervo pode ser reescrito sem tocar em `circulacao`.
+ Em teste, `ContratoDoAcervo` pode ser substituído por uma implementação
  falsa em memória (LSP: o falso ocupa o lugar do verdadeiro).
+ Se `acervo` virar um serviço separado, o contrato vira a API REST dele e o
  consumidor troca só a implementação injetada.
- Mais código: cada operação cruzada exige método no contrato, implementação e
  DTO. Uma consulta "rápida" na tabela do outro módulo deixa de ser permitida.
- O contrato precisa ser estável: mudar a assinatura obriga a mudar o
  consumidor (CA do acervo).
