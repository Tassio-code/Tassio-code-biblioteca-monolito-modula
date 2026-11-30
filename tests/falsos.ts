/**
 * Implementações FALSAS, em memória, das abstrações do sistema.
 *
 * É isto que o DIP compra: os serviços recebem interfaces, então nos testes
 * entregamos estas classes no lugar das SQL e testamos as regras de negócio
 * sem Postgres, sem Docker, em milissegundos. Nenhum serviço é alterado.
 */
import { ContratoDoAcervo, LivroResumo } from "../src/acervo/contrato";
import { Livro } from "../src/acervo/entidade";
import { RepositorioDeLivros } from "../src/acervo/repositorio";
import { Emprestimo, Membro } from "../src/circulacao/entidades";
import { RepositorioDeEmprestimos, RepositorioDeMembros } from "../src/circulacao/repositorio";
import { RegraDeNegocio } from "../src/comum/erros";

export class RepositorioDeLivrosEmMemoria implements RepositorioDeLivros {
  itens = new Map<number, Livro>();

  async inserir(titulo: string, autor: string): Promise<Livro> {
    const livro = { id: this.itens.size + 1, titulo, autor, disponivel: true };
    this.itens.set(livro.id, livro);
    return livro;
  }
  async atualizarDisponibilidade(livroId: number, disponivel: boolean): Promise<void> {
    this.itens.get(livroId)!.disponivel = disponivel;
  }
  async listar(): Promise<Livro[]> {
    return [...this.itens.values()];
  }
  async buscarPorId(livroId: number): Promise<Livro | null> {
    return this.itens.get(livroId) ?? null;
  }
  async buscarParaAtualizar(livroId: number): Promise<Livro | null> {
    return this.buscarPorId(livroId); // em memória não há concorrência; a trava é no-op
  }
}

export class RepositorioDeMembrosEmMemoria implements RepositorioDeMembros {
  itens = new Map<number, Membro>();

  async inserir(nome: string, email: string): Promise<Membro> {
    const membro = { id: this.itens.size + 1, nome, email };
    this.itens.set(membro.id, membro);
    return membro;
  }
  async buscarPorId(membroId: number): Promise<Membro | null> {
    return this.itens.get(membroId) ?? null;
  }
  async buscarPorEmail(email: string): Promise<Membro | null> {
    return [...this.itens.values()].find((m) => m.email === email) ?? null;
  }
}

export class RepositorioDeEmprestimosEmMemoria implements RepositorioDeEmprestimos {
  itens = new Map<number, Emprestimo>();

  async inserir(livroId: number, membroId: number): Promise<Emprestimo> {
    const e: Emprestimo = {
      id: this.itens.size + 1,
      livro_id: livroId,
      membro_id: membroId,
      data_emprestimo: new Date(),
      data_devolucao: null,
    };
    this.itens.set(e.id, e);
    return e;
  }
  async registrarDevolucao(emprestimoId: number): Promise<Emprestimo> {
    const e = this.itens.get(emprestimoId)!;
    e.data_devolucao = new Date();
    return e;
  }
  async buscarPorId(emprestimoId: number): Promise<Emprestimo | null> {
    return this.itens.get(emprestimoId) ?? null;
  }
  async buscarAtivoPorLivro(livroId: number): Promise<Emprestimo | null> {
    return [...this.itens.values()].find((e) => e.livro_id === livroId && e.data_devolucao === null) ?? null;
  }
  async listarPorMembro(membroId: number): Promise<Emprestimo[]> {
    return [...this.itens.values()].filter((e) => e.membro_id === membroId);
  }
}

/** Um acervo inteiro de mentira: a circulação não percebe a diferença (LSP). */
export class AcervoFalso implements ContratoDoAcervo {
  livros = new Map<number, LivroResumo>();
  chamadas: string[] = [];

  adicionar(id: number, titulo: string, disponivel = true): void {
    this.livros.set(id, { id, titulo, disponivel });
  }
  async consultarLivro(livroId: number): Promise<LivroResumo | null> {
    return this.livros.get(livroId) ?? null;
  }
  async marcarEmprestado(livroId: number): Promise<void> {
    this.chamadas.push(`marcarEmprestado(${livroId})`);
    const livro = this.livros.get(livroId)!;
    if (!livro.disponivel) throw new RegraDeNegocio("já emprestado");
    this.livros.set(livroId, { ...livro, disponivel: false });
  }
  async marcarDisponivel(livroId: number): Promise<void> {
    this.chamadas.push(`marcarDisponivel(${livroId})`);
    const livro = this.livros.get(livroId)!;
    this.livros.set(livroId, { ...livro, disponivel: true });
  }
}
