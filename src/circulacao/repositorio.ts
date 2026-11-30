/**
 * MÓDULO CIRCULAÇÃO — repositórios (interface + implementação SQL).
 * Nenhum método faz COMMIT: a transação é da requisição (ADR-007).
 */
import type { PoolClient } from "pg";

import { Emprestimo, Membro, SCHEMA } from "./entidades";

export interface RepositorioDeMembros {
  inserir(nome: string, email: string): Promise<Membro>;
  buscarPorId(membroId: number): Promise<Membro | null>;
  buscarPorEmail(email: string): Promise<Membro | null>;
}

export interface RepositorioDeEmprestimos {
  inserir(livroId: number, membroId: number): Promise<Emprestimo>;
  registrarDevolucao(emprestimoId: number): Promise<Emprestimo>;
  buscarPorId(emprestimoId: number): Promise<Emprestimo | null>;
  buscarAtivoPorLivro(livroId: number): Promise<Emprestimo | null>;
  listarPorMembro(membroId: number): Promise<Emprestimo[]>;
}

export class RepositorioDeMembrosSQL implements RepositorioDeMembros {
  constructor(private readonly sessao: PoolClient) {}

  async inserir(nome: string, email: string): Promise<Membro> {
    const r = await this.sessao.query<Membro>(
      `INSERT INTO ${SCHEMA}.membros (nome, email) VALUES ($1, $2) RETURNING *`,
      [nome, email],
    );
    return r.rows[0];
  }

  async buscarPorId(membroId: number): Promise<Membro | null> {
    const r = await this.sessao.query<Membro>(`SELECT * FROM ${SCHEMA}.membros WHERE id = $1`, [membroId]);
    return r.rows[0] ?? null;
  }

  async buscarPorEmail(email: string): Promise<Membro | null> {
    const r = await this.sessao.query<Membro>(`SELECT * FROM ${SCHEMA}.membros WHERE email = $1`, [email]);
    return r.rows[0] ?? null;
  }
}

export class RepositorioDeEmprestimosSQL implements RepositorioDeEmprestimos {
  constructor(private readonly sessao: PoolClient) {}

  async inserir(livroId: number, membroId: number): Promise<Emprestimo> {
    const r = await this.sessao.query<Emprestimo>(
      `INSERT INTO ${SCHEMA}.emprestimos (livro_id, membro_id, data_emprestimo)
       VALUES ($1, $2, CURRENT_DATE) RETURNING *`,
      [livroId, membroId],
    );
    return r.rows[0];
  }

  async registrarDevolucao(emprestimoId: number): Promise<Emprestimo> {
    const r = await this.sessao.query<Emprestimo>(
      `UPDATE ${SCHEMA}.emprestimos SET data_devolucao = CURRENT_DATE WHERE id = $1 RETURNING *`,
      [emprestimoId],
    );
    return r.rows[0];
  }

  async buscarPorId(emprestimoId: number): Promise<Emprestimo | null> {
    const r = await this.sessao.query<Emprestimo>(`SELECT * FROM ${SCHEMA}.emprestimos WHERE id = $1`, [emprestimoId]);
    return r.rows[0] ?? null;
  }

  async buscarAtivoPorLivro(livroId: number): Promise<Emprestimo | null> {
    const r = await this.sessao.query<Emprestimo>(
      `SELECT * FROM ${SCHEMA}.emprestimos WHERE livro_id = $1 AND data_devolucao IS NULL`,
      [livroId],
    );
    return r.rows[0] ?? null;
  }

  async listarPorMembro(membroId: number): Promise<Emprestimo[]> {
    const r = await this.sessao.query<Emprestimo>(
      `SELECT * FROM ${SCHEMA}.emprestimos WHERE membro_id = $1 ORDER BY id`,
      [membroId],
    );
    return r.rows;
  }
}
