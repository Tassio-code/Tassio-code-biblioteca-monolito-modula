/**
 * MÓDULO CIRCULAÇÃO — serviço: regras de empréstimo e devolução.
 *
 * A ÚNICA coisa que este módulo importa do acervo é o contrato público:
 *     import { ContratoDoAcervo } from "../acervo/contrato";
 * Nunca `../acervo/entidade`, nunca `../acervo/servico`.
 *
 * O serviço recebe o ContratoDoAcervo pelo construtor (injeção de
 * dependência) e não sabe qual classe concreta está por trás: DIP (Aula 05).
 * A classe também IMPLEMENTA o contrato público da circulação.
 */
import { ContratoDoAcervo } from "../acervo/contrato";
import { NaoEncontrado, RegraDeNegocio } from "../comum/erros";
import { ContratoDaCirculacao, EmprestimoResumo } from "./contrato";
import { Emprestimo, Membro } from "./entidades";
import { RepositorioDeEmprestimos, RepositorioDeMembros } from "./repositorio";

export class ServicoDeCirculacao implements ContratoDaCirculacao {
  constructor(
    private readonly membros: RepositorioDeMembros,
    private readonly emprestimos: RepositorioDeEmprestimos,
    private readonly acervo: ContratoDoAcervo,
  ) {}

  // ---------- operações usadas pelas rotas do próprio módulo ----------
  async cadastrarMembro(nome: string, email: string): Promise<Membro> {
    if (await this.membros.buscarPorEmail(email)) {
      throw new RegraDeNegocio(`Já existe um membro com o e-mail ${email}.`);
    }
    return this.membros.inserir(nome, email);
  }

  async emprestar(livroId: number, membroId: number): Promise<Emprestimo> {
    const membro = await this.membros.buscarPorId(membroId);
    if (!membro) throw new NaoEncontrado(`Membro ${membroId} não encontrado.`);

    // Pergunta ao OUTRO módulo, pelo contrato, se o livro existe e está livre.
    const livro = await this.acervo.consultarLivro(livroId);
    if (!livro) throw new NaoEncontrado(`Livro ${livroId} não encontrado.`);
    if (!livro.disponivel) throw new RegraDeNegocio(`O livro '${livro.titulo}' já está emprestado.`);

    // Pede ao acervo para mudar o estado do livro (com trava de linha). Quem grava é o acervo.
    // As duas gravações entram na MESMA transação: se a próxima linha falhar, a
    // unidade de trabalho desfaz esta também (ADR-007).
    await this.acervo.marcarEmprestado(livroId);

    return this.emprestimos.inserir(livroId, membro.id);
  }

  async devolver(emprestimoId: number): Promise<Emprestimo> {
    const emprestimo = await this.emprestimos.buscarPorId(emprestimoId);
    if (!emprestimo) throw new NaoEncontrado(`Empréstimo ${emprestimoId} não encontrado.`);
    if (emprestimo.data_devolucao !== null) throw new RegraDeNegocio("Este empréstimo já foi devolvido.");

    await this.acervo.marcarDisponivel(emprestimo.livro_id);
    return this.emprestimos.registrarDevolucao(emprestimoId);
  }

  // ---------- operações do CONTRATO PÚBLICO da circulação ----------
  async livroEstaEmprestado(livroId: number): Promise<boolean> {
    return (await this.emprestimos.buscarAtivoPorLivro(livroId)) !== null;
  }

  async listarEmprestimosDoMembro(membroId: number): Promise<EmprestimoResumo[]> {
    if (!(await this.membros.buscarPorId(membroId))) throw new NaoEncontrado(`Membro ${membroId} não encontrado.`);
    const lista = await this.emprestimos.listarPorMembro(membroId);
    return lista.map((e) => ({
      id: e.id,
      livroId: e.livro_id,
      membroId: e.membro_id,
      dataEmprestimo: e.data_emprestimo,
      dataDevolucao: e.data_devolucao,
      ativo: e.data_devolucao === null,
    }));
  }
}
