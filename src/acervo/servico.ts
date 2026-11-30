/**
 * MÓDULO ACERVO — serviço: regras de negócio do acervo.
 *
 * A classe IMPLEMENTA o ContratoDoAcervo: é assim que o módulo cumpre o que
 * prometeu no contrato público. O módulo `circulacao` recebe este objeto,
 * mas tipado como ContratoDoAcervo — nunca vê a classe nem a tabela.
 *
 * Concorrência (ADR-008): `marcarEmprestado` lê o livro COM TRAVA de linha e
 * só depois confere "está disponível?". Duas requisições simultâneas para o
 * mesmo livro ficam em fila no banco; a segunda recebe RegraDeNegocio.
 */
import { NaoEncontrado, RegraDeNegocio } from "../comum/erros";
import { ContratoDoAcervo, LivroResumo } from "./contrato";
import { Livro } from "./entidade";
import { RepositorioDeLivros } from "./repositorio";

export class ServicoDoAcervo implements ContratoDoAcervo {
  constructor(private readonly repositorio: RepositorioDeLivros) {}

  // ---------- operações usadas pelas rotas do próprio módulo ----------
  cadastrar(titulo: string, autor: string): Promise<Livro> {
    return this.repositorio.inserir(titulo, autor);
  }

  listar(): Promise<Livro[]> {
    return this.repositorio.listar();
  }

  // ---------- operações do CONTRATO PÚBLICO (usadas pela circulação) ----------
  async consultarLivro(livroId: number): Promise<LivroResumo | null> {
    const livro = await this.repositorio.buscarPorId(livroId);
    if (!livro) return null;
    // Converte a linha interna em um resumo: o outro módulo não vê a tabela.
    return { id: livro.id, titulo: livro.titulo, disponivel: livro.disponivel };
  }

  async marcarEmprestado(livroId: number): Promise<void> {
    const livro = await this.obterTravado(livroId);
    if (!livro.disponivel) throw new RegraDeNegocio(`O livro '${livro.titulo}' já está emprestado.`);
    await this.repositorio.atualizarDisponibilidade(livroId, false);
  }

  async marcarDisponivel(livroId: number): Promise<void> {
    await this.obterTravado(livroId);
    await this.repositorio.atualizarDisponibilidade(livroId, true);
  }

  private async obterTravado(livroId: number): Promise<Livro> {
    const livro = await this.repositorio.buscarParaAtualizar(livroId);
    if (!livro) throw new NaoEncontrado(`Livro ${livroId} não encontrado.`);
    return livro;
  }
}
