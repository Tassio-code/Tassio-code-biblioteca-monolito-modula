/**
 * MONTAGEM — injeção de dependência manual (ADR-006).
 *
 * Na Aula 05 o professor chama isto de "main": o único lugar onde os objetos
 * concretos são criados ("a sujeira vai para um lugar só"). Nenhum serviço dá
 * `new` em repositório; nenhum módulo dá `new` no serviço do outro.
 *
 * É também o ÚNICO arquivo que importa coisas internas dos DOIS módulos. Ele é
 * a "cola", e por isso fica fora dos módulos.
 *
 * Cadeia montada, uma vez por requisição, sobre a MESMA conexão (= transação):
 *     sessão -> repositórios SQL -> ServicoDoAcervo
 *                                       |
 *                                       v (entregue como ContratoDoAcervo)
 *             repositórios SQL -> ServicoDeCirculacao
 */
import type { PoolClient } from "pg";

import { ContratoDoAcervo } from "./acervo/contrato";
import { RepositorioDeLivrosSQL } from "./acervo/repositorio";
import { ServicoDoAcervo } from "./acervo/servico";
import { ContratoDaCirculacao } from "./circulacao/contrato";
import { RepositorioDeEmprestimosSQL, RepositorioDeMembrosSQL } from "./circulacao/repositorio";
import { ServicoDeCirculacao } from "./circulacao/servico";

// ---------- módulo acervo ----------
export function montarAcervo(sessao: PoolClient): ServicoDoAcervo {
  return new ServicoDoAcervo(new RepositorioDeLivrosSQL(sessao));
}

/** O que os OUTROS módulos recebem do acervo: só o contrato. */
export function contratoDoAcervo(sessao: PoolClient): ContratoDoAcervo {
  return montarAcervo(sessao);
}

// ---------- módulo circulacao ----------
export function montarCirculacao(sessao: PoolClient): ServicoDeCirculacao {
  return new ServicoDeCirculacao(
    new RepositorioDeMembrosSQL(sessao),
    new RepositorioDeEmprestimosSQL(sessao),
    contratoDoAcervo(sessao), // entregue como CONTRATO
  );
}

/** O que os OUTROS módulos receberiam da circulação. Hoje sem consumidor (ver circulacao/contrato.ts). */
export function contratoDaCirculacao(sessao: PoolClient): ContratoDaCirculacao {
  return montarCirculacao(sessao);
}
