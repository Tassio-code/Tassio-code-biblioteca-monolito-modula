/**
 * MÓDULO CIRCULAÇÃO — CONTRATO PÚBLICO.
 *
 * Todo módulo publica o seu contrato (ADR-003): é a única porta pela qual o
 * resto do sistema pode entrar nele, e é o que viraria a API REST do módulo
 * se ele fosse extraído para um serviço separado.
 *
 * Hoje nenhum outro módulo consome este contrato, de propósito: a dependência
 * entre módulos é unidirecional (circulacao -> acervo) para não criar ciclo.
 * Um consumidor natural no futuro é o acervo, para recusar a exclusão de um
 * livro com empréstimo ativo — e nesse dia a decisão sobre o ciclo ganha ADR.
 */
export interface EmprestimoResumo {
  readonly id: number;
  readonly livroId: number;
  readonly membroId: number;
  readonly dataEmprestimo: Date;
  readonly dataDevolucao: Date | null;
  readonly ativo: boolean;
}

export interface ContratoDaCirculacao {
  /** true se existe empréstimo ativo (sem devolução) para o livro. */
  livroEstaEmprestado(livroId: number): Promise<boolean>;
  /** Todos os empréstimos do membro, ativos e devolvidos. */
  listarEmprestimosDoMembro(membroId: number): Promise<EmprestimoResumo[]>;
}
