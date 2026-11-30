/**
 * MÓDULO ACERVO — entidade interna e DDL da tabela própria.
 *
 * Tabela no schema PostgreSQL "acervo". Nenhum outro módulo importa este arquivo.
 */
export const SCHEMA = "acervo";

export interface Livro {
  id: number;
  titulo: string;
  autor: string;
  disponivel: boolean;
}

export const DDL = [
  `CREATE TABLE IF NOT EXISTS ${SCHEMA}.livros (
     id         SERIAL PRIMARY KEY,
     titulo     VARCHAR(200) NOT NULL,
     autor      VARCHAR(120) NOT NULL,
     disponivel BOOLEAN NOT NULL DEFAULT TRUE
   )`,
];
