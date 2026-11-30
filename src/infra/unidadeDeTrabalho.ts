/**
 * INFRAESTRUTURA COMPARTILHADA — uma UNIDADE DE TRABALHO por requisição (ADR-007).
 *
 * Uma requisição = uma conexão = uma transação:
 *   - ao chegar a requisição, pegamos uma conexão do pool e abrimos BEGIN;
 *   - os repositórios só executam SQL nessa conexão; nenhum deles faz COMMIT;
 *   - antes de enviar a resposta: status < 400 → COMMIT; senão → ROLLBACK.
 *
 * Isso resolve a inconsistência "livro marcado como emprestado, mas o
 * empréstimo não foi gravado": ou as duas gravações entram, ou nenhuma.
 * Os repositórios do acervo e da circulação compartilham a MESMA conexão,
 * então a transação atravessa a fronteira dos módulos — possível porque é
 * um monolito com um único banco; em serviços separados seria uma saga.
 */
import type { FastifyInstance } from "fastify";
import type { PoolClient } from "pg";

import { pool } from "./banco";

declare module "fastify" {
  interface FastifyRequest {
    sessao: PoolClient;
    sessaoEncerrada: boolean;
  }
}

export function instalarUnidadeDeTrabalho(app: FastifyInstance): void {
  app.decorateRequest("sessao", null as unknown as PoolClient);
  app.decorateRequest("sessaoEncerrada", false);

  app.addHook("onRequest", async (req) => {
    req.sessao = await pool.connect();
    req.sessaoEncerrada = false;
    await req.sessao.query("BEGIN");
  });

  app.addHook("onSend", async (req, reply, payload) => {
    // Se o pool.connect() falhou no onRequest, não há sessão para encerrar.
    if (req.sessao && !req.sessaoEncerrada) {
      req.sessaoEncerrada = true;
      try {
        await req.sessao.query(reply.statusCode < 400 ? "COMMIT" : "ROLLBACK");
      } finally {
        req.sessao.release();
      }
    }
    return payload;
  });
}
