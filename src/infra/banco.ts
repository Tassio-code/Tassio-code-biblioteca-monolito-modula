/**
 * INFRAESTRUTURA COMPARTILHADA — conexão com o PostgreSQL (pool do `pg`).
 *
 * No monolito modular o banco é ÚNICO (um quantum, um deploy, um banco),
 * mas cada módulo tem as SUAS tabelas, separadas em um schema PostgreSQL
 * próprio: schema "acervo" e schema "circulacao".
 *
 * Este arquivo não conhece nenhum módulo. Ele só sabe abrir conexão e
 * executar o DDL que cada módulo lhe entrega.
 */
import { Pool } from "pg";

export const pool = new Pool({
  connectionString:
    process.env.DATABASE_URL ?? "postgresql://biblioteca:biblioteca@localhost:5432/biblioteca",
});

/** Cria os schemas (um por módulo) e depois as tabelas de cada módulo. */
export async function criarSchemasETabelas(modulos: { schema: string; ddl: string[] }[]): Promise<void> {
  const cliente = await pool.connect();
  try {
    await cliente.query("BEGIN");
    for (const modulo of modulos) {
      await cliente.query(`CREATE SCHEMA IF NOT EXISTS ${modulo.schema}`);
      for (const comando of modulo.ddl) await cliente.query(comando);
    }
    await cliente.query("COMMIT");
  } catch (erro) {
    await cliente.query("ROLLBACK");
    throw erro;
  } finally {
    cliente.release();
  }
}
