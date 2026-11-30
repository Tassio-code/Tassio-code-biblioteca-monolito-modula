/**
 * MÓDULO ACERVO — repositório (único lugar do módulo que fala com o banco).
 *
 * Interface + implementação SQL no mesmo arquivo, para o módulo ficar
 * pequeno. A interface existe pelo motivo da Aula 05: o serviço depende da
 * abstração, e a implementação SQL é um detalhe trocável.
 *
 * - Nenhum método faz COMMIT: a transação é da requisição (ADR-007).
 * - `buscarParaAtualizar` trava a linha (SELECT ... FOR UPDATE) até o fim
 *   da transação: dois pedidos simultâneos para o mesmo livro são
 *   serializados pelo banco (ADR-008).
 */
import type { PoolClient } from "pg";

import { Livro, SCHEMA } from "./entidade";

export interface RepositorioDeLivros {
  inserir(titulo: string, autor: string): Promise<Livro>;
  atualizarDisponibilidade(livroId: number, disponivel: boolean): Promise<void>;
  listar(): Promise<Livro[]>;
  buscarPorId(livroId: number): Promise<Livro | null>;
  /** Como buscarPorId, mas com trava de escrita na linha até o fim da transação. */
  buscarParaAtualizar(livroId: number): Promise<Livro | null>;
}

export class RepositorioDeLivrosSQL implements RepositorioDeLivros {
  constructor(private readonly sessao: PoolClient) {}

  async inserir(titulo: string, autor: string): Promise<Livro> {
    const r = await this.sessao.query<Livro>(
      `INSERT INTO ${SCHEMA}.livros (titulo, autor, disponivel) VALUES ($1, $2, TRUE) RETURNING *`,
      [titulo, autor],
    );
    return r.rows[0];
  }

  async atualizarDisponibilidade(livroId: number, disponivel: boolean): Promise<void> {
    await this.sessao.query(`UPDATE ${SCHEMA}.livros SET disponivel = $2 WHERE id = $1`, [livroId, disponivel]);
  }

  async listar(): Promise<Livro[]> {
    const r = await this.sessao.query<Livro>(`SELECT * FROM ${SCHEMA}.livros ORDER BY id`);
    return r.rows;
  }

  async buscarPorId(livroId: number): Promise<Livro | null> {
    const r = await this.sessao.query<Livro>(`SELECT * FROM ${SCHEMA}.livros WHERE id = $1`, [livroId]);
    return r.rows[0] ?? null;
  }

  async buscarParaAtualizar(livroId: number): Promise<Livro | null> {
    const r = await this.sessao.query<Livro>(`SELECT * FROM ${SCHEMA}.livros WHERE id = $1 FOR UPDATE`, [livroId]);
    return r.rows[0] ?? null;
  }
}
