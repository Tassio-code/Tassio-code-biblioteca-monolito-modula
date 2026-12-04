/**
 * Ponto de entrada da aplicação (um único deploy = monolito).
 *
 * 1. Ao subir, cria os schemas de cada módulo e as tabelas.
 * 2. Instala a unidade de trabalho (uma transação por requisição).
 * 3. Registra as rotas dos dois módulos.
 * 4. Traduz erros de negócio em códigos HTTP (única borda que conhece HTTP).
 */
import Fastify from "fastify";

import * as acervo from "./acervo/entidade";
import { rotasDoAcervo } from "./acervo/rotas";
import * as circulacao from "./circulacao/entidades";
import { rotasDaCirculacao } from "./circulacao/rotas";
import { NaoEncontrado, RegraDeNegocio } from "./comum/erros";
import { criarSchemasETabelas } from "./infra/banco";
import { instalarUnidadeDeTrabalho } from "./infra/unidadeDeTrabalho";

const MODULOS = [
  { schema: acervo.SCHEMA, ddl: acervo.DDL },
  { schema: circulacao.SCHEMA, ddl: circulacao.DDL },
];

async function iniciar(): Promise<void> {
  await criarSchemasETabelas(MODULOS);

  const app = Fastify({ logger: true });

  // ---------- tradução de erros de negócio -> HTTP ----------
  // Precisa vir ANTES de registrar os módulos: cada módulo registrado ganha um contexto
  // próprio do Fastify, que herda o tratador de erros existente naquele momento.
  app.setErrorHandler((erro: unknown, _req, reply) => {
    if (erro instanceof NaoEncontrado) return reply.code(404).send({ erro: erro.message });
    if (erro instanceof RegraDeNegocio) return reply.code(409).send({ erro: erro.message });
    const detalhe = erro as { code?: string; validation?: unknown; message?: string };
    // Última defesa (ADR-008): índice único parcial / e-mail único. O banco recusou
    // a segunda gravação; respondemos 409, não 500.
    if (detalhe.code === "23505") {
      return reply.code(409).send({ erro: "Operação conflita com um registro existente." });
    }
    if (detalhe.validation) return reply.code(422).send({ erro: detalhe.message ?? "Dados inválidos." });
    app.log.error(erro);
    return reply.code(500).send({ erro: "Erro interno." });
  });

  instalarUnidadeDeTrabalho(app);

  await app.register(rotasDoAcervo);
  await app.register(rotasDaCirculacao);

  app.get("/", async () => ({ status: "ok", modulos: MODULOS.map((m) => m.schema) }));

  await app.listen({ port: 8000, host: "0.0.0.0" });
}

iniciar().catch((erro) => {
  console.error(erro);
  process.exit(1);
});
