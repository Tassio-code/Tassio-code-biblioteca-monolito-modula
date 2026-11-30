/**
 * MÓDULO ACERVO — rotas HTTP (ponto de entrada do módulo).
 *
 * 2 rotas: POST /livros e GET /livros. A rota não tem lógica: valida o
 * formato, pede o serviço à montagem e repassa.
 */
import type { FastifyInstance } from "fastify";

import { montarAcervo } from "../montagem";

const esquemaLivroEntrada = {
  type: "object",
  required: ["titulo", "autor"],
  properties: {
    titulo: { type: "string", minLength: 1, maxLength: 200 },
    autor: { type: "string", minLength: 1, maxLength: 120 },
  },
} as const;

export async function rotasDoAcervo(app: FastifyInstance): Promise<void> {
  app.post<{ Body: { titulo: string; autor: string } }>(
    "/livros",
    { schema: { body: esquemaLivroEntrada } },
    async (req, reply) => {
      const livro = await montarAcervo(req.sessao).cadastrar(req.body.titulo, req.body.autor);
      return reply.code(201).send(livro);
    },
  );

  app.get("/livros", async (req) => montarAcervo(req.sessao).listar());
}
