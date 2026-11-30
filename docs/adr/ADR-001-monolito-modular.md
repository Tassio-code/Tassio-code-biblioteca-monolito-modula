# ADR-001: Estilo arquitetural Monolito Modular, particionado por domínio

## Status
Aceita — 2026-11-14

## Contexto
O sistema é uma biblioteca pequena: cadastro de livros e membros, empréstimo e
devolução. Equipe de duas pessoas, prazo de duas semanas, nenhuma exigência de
escalabilidade ou de alta disponibilidade. As características arquiteturais
priorizadas (ver `docs/caracteristicas.md`) são simplicidade, manutenibilidade e
testabilidade. O enunciado exige que o sistema siga a organização
"B · Monolito modular".

Alternativas consideradas: arquitetura em camadas (particionamento técnico) e
estilos distribuídos (service-based, event-driven). Os distribuídos foram
descartados pelo custo operacional e pelas falácias da computação distribuída,
sem nenhuma característica que os justificasse.

## Decisão
O sistema é um monolito modular: uma única unidade de implantação e um único
banco, com o particionamento de topo feito por domínio. Cada módulo é um
diretório de alto nível em `app/` (`acervo`, `circulacao`). As camadas
(rota, serviço, repositório) existem dentro de cada módulo como detalhe de
implementação, não como partição da arquitetura.

## Consequências
+ Uma mudança de domínio (ex.: regra nova de empréstimo) fica contida em um
  módulo, em vez de atravessar todas as camadas.
+ Facilita migrar um módulo para um serviço separado no futuro, porque os
  dados e o código já estão separados por domínio.
+ Deploy e operação simples: um container de aplicação e um de banco.
- Exige governança: nada impede tecnicamente um módulo de importar o interior
  do outro. A regra é mantida por revisão de código (ver ADR-003).
- Sem tolerância a falhas: uma falha em um módulo derruba a aplicação inteira.
- Não escala por módulo; escala só a aplicação inteira.
