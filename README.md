# Biblioteca — Monolito Modular

Sistema de biblioteca: cadastro de livros e membros, empréstimos e devoluções.
Trabalho semestral de Arquitetura de Software, organização **B · Monolito modular**.

- Uma aplicação, um banco PostgreSQL em container próprio, **dois módulos** de domínio
- `acervo` (Livro) e `circulacao` (Membro, Emprestimo); 5 rotas
- Node 20 · TypeScript · Fastify · `pg` (SQL sem ORM) · Docker Compose
- Decisões em `docs/adr/` (9 ADRs); análise de características e componentes em `docs/`
- Testes sem banco em `tests/` (`npm test`)

## Como rodar

```bash
docker compose up --build
```

A API responde em `http://localhost:8000`. Os arquivos `demo.ps1` (PowerShell), `curl-demo.sh` (bash) e
`requisicoes.http` (extensão REST Client do VS Code) trazem um exemplo de uso completo: cadastrar livro e membro, emprestar,
tentar emprestar de novo (409), devolver, devolver de novo (409), livro inexistente (404).

```bash
docker ps                                                          # biblioteca-app e biblioteca-banco
docker compose exec banco psql -U biblioteca -c "\dn"              # schemas: acervo, circulacao
docker compose exec banco psql -U biblioteca -c "\dt acervo.*"
docker compose exec banco psql -U biblioteca -c "select * from circulacao.emprestimos;"
docker compose down -v                                             # derruba e apaga o banco
```

Testes, fora do Docker (só precisam do Node 20+):

```bash
npm install
npm test                      # compila e roda os testes com falsos em memória
grep "acervo/" src/circulacao/*.ts   # a única importação do acervo é o contrato
```

## Rotas

| Rota | Módulo | Efeito |
| --- | --- | --- |
| `POST /livros` | acervo | cadastra um livro |
| `GET /livros` | acervo | lista livros com disponibilidade |
| `POST /membros` | circulação | cadastra um membro (e-mail único) |
| `POST /emprestimos` | circulação | empresta um livro disponível a um membro |
| `POST /emprestimos/:id/devolucao` | circulação | registra a devolução e libera o livro |

Erros de negócio: `404` (livro, membro ou empréstimo inexistente), `409` (livro já emprestado,
devolução repetida, e-mail duplicado), `422` (formato inválido).

## Estrutura

```
src/
├── main.ts                   ponto de entrada: cria schemas/tabelas, instala a unidade de trabalho, registra rotas, traduz erros em HTTP
├── montagem.ts               injeção de dependência: único lugar que cria os objetos concretos
├── infra/
│   ├── banco.ts              pool de conexões e criação de schemas/tabelas
│   └── unidadeDeTrabalho.ts  uma transação por requisição (ADR-007)
├── comum/
│   └── erros.ts              NaoEncontrado, RegraDeNegocio
├── acervo/                   MÓDULO 1 — catálogo e disponibilidade
│   ├── contrato.ts           ← o único arquivo que outro módulo pode importar
│   ├── entidade.ts           Livro + DDL (schema "acervo")
│   ├── repositorio.ts        interface + implementação SQL (com FOR UPDATE)
│   ├── servico.ts            ServicoDoAcervo (implementa ContratoDoAcervo)
│   └── rotas.ts
└── circulacao/               MÓDULO 2 — membros, empréstimos e devoluções
    ├── contrato.ts           contrato público da circulação
    ├── entidades.ts          Membro, Emprestimo + DDL (schema "circulacao", índice único parcial)
    ├── repositorio.ts
    ├── servico.ts            ServicoDeCirculacao (recebe ContratoDoAcervo)
    └── rotas.ts
docs/
├── caracteristicas.md        características arquiteturais priorizadas e eliminadas
├── componentes-logicos.md    Actor/Action, responsabilidades, acoplamento
└── adr/ADR-001 … ADR-009     registros de decisão
tests/                        testes sem banco (falsos em memória)
```

## Requisitos da organização B

| Requisito | Onde está |
| --- | --- |
| Módulos separados por domínio | `src/acervo/` e `src/circulacao/`, cada um com rotas, serviço, repositório e tabelas próprios. As camadas existem dentro do módulo, como detalhe de implementação (ADR-001, ADR-002). |
| Cada módulo com contrato público | `acervo/contrato.ts` (`ContratoDoAcervo` + `LivroResumo`) e `circulacao/contrato.ts` (`ContratoDaCirculacao` + `EmprestimoResumo`). Cada serviço implementa o contrato do seu módulo; `circulacao` importa do acervo apenas o contrato (ADR-003). |
| Cada módulo com tabelas próprias | Um schema PostgreSQL por módulo (`acervo`, `circulacao`). Sem chave estrangeira entre módulos: `emprestimos.livro_id` é um inteiro, e a existência do livro é garantida pelo contrato (ADR-004). |

## Requisitos técnicos

| Requisito | Como |
| --- | --- |
| Repositório git | este repositório |
| Roda com Docker | `Dockerfile` em duas etapas (compila o TypeScript, roda só o JavaScript) + `docker-compose.yml` |
| PostgreSQL em container próprio | serviço `banco` (`postgres:16`), volume `dados`, healthcheck; a aplicação só sobe quando o banco responde (ADR-005) |

## Como uma requisição atravessa os módulos

`POST /emprestimos`:

1. O hook `onRequest` abre uma conexão e uma transação (`BEGIN`).
2. A rota da circulação valida o corpo e pede o serviço a `montagem.ts`, que cria os repositórios
   sobre essa conexão e entrega o `ServicoDoAcervo` tipado como `ContratoDoAcervo`.
3. O serviço busca o membro; consulta o livro pelo contrato do acervo; valida disponibilidade.
4. Pede ao acervo para marcar o livro. O acervo lê a linha com `FOR UPDATE` e confere de novo:
   requisições simultâneas para o mesmo livro ficam em fila (ADR-008).
5. Grava o empréstimo nas tabelas da circulação.
6. O hook `onSend` faz `COMMIT` se a resposta for de sucesso; qualquer erro resulta em `ROLLBACK`
   das duas gravações (ADR-007). Se mesmo assim dois empréstimos ativos do mesmo livro tentassem
   entrar, o índice único parcial recusa o segundo e a API responde 409.

## Decisões registradas

| ADR | Decisão |
| --- | --- |
| 001 | Monolito modular, particionado por domínio |
| 002 | Dois módulos: acervo e circulação |
| 003 | Todo módulo publica um contrato; comunicação só por ele |
| 004 | Tabelas próprias em schemas separados, sem FK entre módulos |
| 005 | Docker Compose, PostgreSQL em container próprio |
| 006 | Injeção de dependência manual em `montagem.ts` |
| 007 | Uma transação por requisição |
| 008 | Trava de linha e índice único parcial contra empréstimo duplo |
| 009 | Implementação em TypeScript (Fastify + pg) no lugar de Python |

Cada ADR traz contexto, alternativas consideradas, decisão e consequências positivas e negativas.

## Limitações conhecidas

- Tabelas criadas com `CREATE TABLE IF NOT EXISTS` ao subir; sem migrações.
- Testes cobrem as regras dos serviços; não cobrem as rotas nem um PostgreSQL real.
- A fronteira entre módulos é convenção verificada em revisão de código, não por ferramenta.
- Sem autenticação; credenciais fixas no `docker-compose.yml`.
- A transação que atravessa módulos depende de haver um único banco; se um módulo for extraído
  para um serviço, passa a exigir compensação ou saga.
