# Componentes lógicos

Arquitetura lógica primeiro (o quê), física depois (como). Os módulos abaixo
são os componentes de topo e correspondem às pastas de `app/`.

## Identificação: Actor/Action

| Ator | Ação | Componente |
| --- | --- | --- |
| Bibliotecário | Cadastrar livro no catálogo | Acervo |
| Bibliotecário | Consultar catálogo | Acervo |
| Bibliotecário | Cadastrar membro | Circulação |
| Membro (no balcão) | Levar um livro emprestado | Circulação |
| Membro (no balcão) | Devolver um livro | Circulação |
| Sistema | Marcar livro como indisponível / disponível | Acervo |

Seis ações, dois componentes. Repare que "marcar disponível" aparece de novo
dentro de "devolver": é o mesmo componente reutilizado, como um componente de notificação reutilizado por vários fluxos.

## Por que não um componente por entidade (Entity Trap)

`LivroManager`, `MembroManager`, `EmprestimoManager` nomeiam entidades, não
funções. Virariam depósitos. Os nomes escolhidos dizem o que fazem: Acervo
mantém o catálogo; Circulação registra saída e volta.

## Declaração de responsabilidade (teste das conjunções)

- **Acervo**: "Mantém o catálogo de livros e a disponibilidade de cada
  exemplar." O "e" aqui liga duas faces do mesmo dado (o exemplar), não dois
  atores: quem muda o catálogo e quem muda a disponibilidade é o mesmo
  componente.
- **Circulação**: "Registra a saída e a volta de livros para membros
  cadastrados." Mesma observação: saída e volta são o mesmo fluxo, lido nas
  duas direções.

## Acoplamento estático

| Componente | CA (quem depende dele) | CE (de quem depende) | CT |
| --- | --- | --- | --- |
| Acervo | 1 (Circulação) | 0 | 1 |
| Circulação | 0 | 1 (Acervo, via contrato) | 1 |

Total do sistema: 2. A seta vai em um sentido só, Circulação → Acervo.
Acervo tem CA = 1, então seu contrato precisa ser estável; é por isso que ele
expõe só três operações.

## Acoplamento temporal

Ao emprestar, `marcar_emprestado` precisa acontecer antes de gravar o
`Emprestimo`. Os dois estão na mesma unidade de trabalho, dentro de
`ServicoDeCirculacao.emprestar`. Nenhuma ferramenta acusa isso; está
documentado aqui e no código.

## Arquitetura lógica × física

- Lógica: dois componentes, um repositório por entidade, atores
  bibliotecário/membro/sistema. Sem banco, sem HTTP.
- Física (ADR-001, ADR-005): um monolito em um container, um PostgreSQL em
  outro, comunicação interna por chamada de método, um banco com dois schemas.
