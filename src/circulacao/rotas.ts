/**
 * MÓDULO CIRCULAÇÃO — rotas HTTP.
 * 3 rotas: POST /membros, POST /emprestimos, POST /emprestimos/:id/devolucao.
 */
import type { FastifyInstance } from "fastify";

import { montarCirculacao } from "../montagem";

const esquemaMembroEntrada = {
  type: "object",
  required: ["nome", "email"],
  properties: {
    nome: { type: "string", minLength: 1, maxLength: 120 },
    email: { type: "string", format: "email", maxLength: 120 },
  },
} as const;

const esquemaEmprestimoEntrada = {
  type: "object",
  required: ["livro_id", "membro_id"],
  properties: {
    livro_id: { type: "integer", minimum: 1 },
    membro_id: { type: "integer", minimum: 1 },
  },
} as const;

export async function rotasDaCirculacao(app: FastifyInstance): Promise<void> {
  app.post<{ Body: { nome: string; email: string } }>(
    "/membros",
    { schema: { body: esquemaMembroEntrada } },
    async (req, reply) => {
      const membro = await montarCirculacao(req.sessao).cadastrarMembro(req.body.nome, req.body.email);
      return reply.code(201).send(membro);
    },
  );

  app.post<{ Body: { livro_id: number; membro_id: number } }>(
    "/emprestimos",
    { schema: { body: esquemaEmprestimoEntrada } },
    async (req, reply) => {
      const emprestimo = await montarCirculacao(req.sessao).emprestar(req.body.livro_id, req.body.membro_id);
      return reply.code(201).send(emprestimo);
    },
  );

  app.post<{ Params: { id: string } }>(
    "/emprestimos/:id/devolucao",
    { schema: { params: { type: "object", properties: { id: { type: "integer" } } } } },
    async (req) => montarCirculacao(req.sessao).devolver(Number(req.params.id)),
  );
}
