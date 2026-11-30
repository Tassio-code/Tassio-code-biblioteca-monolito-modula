/**
 * MÓDULO ACERVO — CONTRATO PÚBLICO.
 *
 * Este é o ÚNICO arquivo do módulo `acervo` que outros módulos podem importar.
 * Tudo o mais (entidade, repositório, serviço, rotas) é detalhe interno.
 *
 * O contrato tem duas partes:
 *   1. LivroResumo — a "foto" de um livro que sai do módulo. É um objeto
 *      simples, NÃO é a linha da tabela. Assim o outro módulo não enxerga
 *      a tabela nem o SQL.
 *   2. ContratoDoAcervo — interface com as operações que o módulo promete.
 *
 * Quem implementa o contrato é o ServicoDoAcervo (em servico.ts).
 * Quem usa o contrato é o módulo `circulacao` — e ele depende SÓ desta
 * abstração (DIP), nunca da classe concreta.
 */
export interface LivroResumo {
  readonly id: number;
  readonly titulo: string;
  readonly disponivel: boolean;
}

export interface ContratoDoAcervo {
  /** Devolve o resumo do livro, ou null se não existir. */
  consultarLivro(livroId: number): Promise<LivroResumo | null>;
  /** Marca o livro como indisponível. Lança RegraDeNegocio se já estava. */
  marcarEmprestado(livroId: number): Promise<void>;
  /** Marca o livro como disponível de novo. */
  marcarDisponivel(livroId: number): Promise<void>;
}
