# ADR-006: Injeção de dependência manual, concentrada em `src/montagem.ts`

## Status
Aceita — 2026-11-14

## Contexto
Serviços dependem de repositórios, e o serviço de circulação depende do
contrato do acervo. Era preciso decidir quem cria os objetos concretos.

Alternativas consideradas:
1. Cada classe cria o que precisa (`new` dentro do serviço). Descartada:
   acopla a regra de negócio ao detalhe (banco) e impede testar sem Postgres.
2. Container de IoC (biblioteca de terceiros). Descartada: para seis fábricas,
   o container só esconderia a montagem sem simplificar nada.
3. Injeção manual: funções de montagem chamadas pela rota, uma vez por requisição. Escolhida.

## Decisão
Todos os objetos concretos são criados em `src/montagem.ts`, em funções
`montarAcervo` e `montarCirculacao` que recebem a conexão da requisição. Os
serviços recebem suas dependências pelo construtor, tipadas como interfaces
(`RepositorioDeLivros`, `ContratoDoAcervo`). As rotas chamam a função de
montagem passando `req.sessao`; a conexão abre no início da requisição e é
devolvida ao pool no fim (ADR-007).

## Consequências
+ Um único arquivo conhece as classes concretas; trocar a implementação de um
  repositório ou do contrato é mudar uma linha nele.
+ Serviços testáveis com repositórios e contratos falsos em memória.
+ Escopo "uma sessão por requisição" sem nenhum Singleton.
- `montagem.ts` cresce a cada serviço novo e vira o arquivo mais editado.
- Esquecer uma fábrica só aparece em tempo de execução, não ao iniciar.
