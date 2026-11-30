# Características arquiteturais

Domínio: o que o sistema faz — cadastrar livros e membros, emprestar e devolver.
Características: como ele precisa ser construído. Abaixo, as que passam nos
três critérios (não é do domínio, influencia a estrutura, é crítica).

## Priorizadas (em ordem)

| Característica | Categoria | Por que é crítica aqui | Onde aparece na estrutura |
| --- | --- | --- | --- |
| Simplicidade / viabilidade | transversal | Equipe de duas pessoas e prazo curto; o sistema precisa subir e funcionar sem surpresas | Monolito, um banco, dois containers |
| Manutenibilidade | estrutural | Uma mudança de domínio precisa ficar contida em um lugar | Particionamento por domínio; módulos com contrato |
| Testabilidade | estrutural | Regras de negócio precisam ser verificáveis sem banco | DIP: serviços dependem de abstrações; montagem em um lugar só |
| Instalabilidade | estrutural | Precisa subir igual em qualquer máquina | Docker Compose, imagem oficial do Postgres |

## Implícitas (ninguém escreveu, mas sem elas falha)

- Confiabilidade mínima: não emprestar livro já emprestado, não devolver duas
  vezes. Resolvida por regras de negócio no serviço.
- Integridade dos dados do próprio módulo: FK dentro do módulo, e-mail único.

## Eliminadas de propósito ("se tivéssemos que eliminar uma, qual seria?")

- Escalabilidade e elasticidade: biblioteca de bairro, dezenas de usuários.
  Um monolito atende. Foi a primeira a sair.
- Disponibilidade 24/7 e tolerância a falhas: fora do escopo; uma falha derruba
  tudo, e isso é aceito.
- Segurança (autenticação/autorização): não exigida pelo enunciado; ficaria
  como característica de design, não de arquitetura, neste tamanho.

## Trade-off assumido

Ganhamos simplicidade e manutenibilidade; pagamos com ausência de
escalabilidade por módulo e de tolerância a falhas. É a arquitetura menos pior para o contexto: sistema pequeno e prazo curto.
