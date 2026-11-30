/**
 * MÓDULO CIRCULAÇÃO — entidades internas (Membro e Emprestimo) e DDL.
 *
 * Tabelas próprias, no schema PostgreSQL "circulacao".
 *
 * ATENÇÃO ao `livro_id` em emprestimos: é um número simples, SEM FOREIGN KEY
 * para acervo.livros. Uma chave estrangeira cruzando módulos faria o banco
 * amarrar os dois; aqui quem garante que o livro existe é o contrato do
 * acervo, chamado pelo serviço. É isso que torna as tabelas "próprias".
 *
 * Última defesa contra empréstimo duplo (ADR-008): um índice ÚNICO PARCIAL
 * garante, no próprio banco, no máximo um empréstimo ativo por livro.
 */
export const SCHEMA = "circulacao";

export interface Membro {
  id: number;
  nome: string;
  email: string;
}

export interface Emprestimo {
  id: number;
  livro_id: number;
  membro_id: number;
  data_emprestimo: Date;
  data_devolucao: Date | null;
}

export const DDL = [
  `CREATE TABLE IF NOT EXISTS ${SCHEMA}.membros (
     id    SERIAL PRIMARY KEY,
     nome  VARCHAR(120) NOT NULL,
     email VARCHAR(120) NOT NULL UNIQUE
   )`,
  `CREATE TABLE IF NOT EXISTS ${SCHEMA}.emprestimos (
     id              SERIAL PRIMARY KEY,
     livro_id        INTEGER NOT NULL,                                   -- referência lógica; sem FK de propósito
     membro_id       INTEGER NOT NULL REFERENCES ${SCHEMA}.membros(id),  -- FK dentro do mesmo módulo: ok
     data_emprestimo DATE NOT NULL DEFAULT CURRENT_DATE,
     data_devolucao  DATE NULL
   )`,
  `CREATE UNIQUE INDEX IF NOT EXISTS um_emprestimo_ativo_por_livro
     ON ${SCHEMA}.emprestimos (livro_id) WHERE data_devolucao IS NULL`,
];
