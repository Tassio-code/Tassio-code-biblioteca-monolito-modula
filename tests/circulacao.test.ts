/**
 * Regras de negócio da circulação, testadas SEM banco.
 * Prova do DIP: o ServicoDeCirculacao recebe interfaces e aqui recebe as
 * versões em memória. O código do serviço é exatamente o de produção.
 */
import assert from "node:assert/strict";
import { beforeEach, describe, it } from "node:test";

import { ServicoDeCirculacao } from "../src/circulacao/servico";
import { NaoEncontrado, RegraDeNegocio } from "../src/comum/erros";
import { AcervoFalso, RepositorioDeEmprestimosEmMemoria, RepositorioDeMembrosEmMemoria } from "./falsos";

describe("ServicoDeCirculacao", () => {
  let acervo: AcervoFalso;
  let servico: ServicoDeCirculacao;

  beforeEach(async () => {
    acervo = new AcervoFalso();
    acervo.adicionar(1, "Dom Casmurro");
    servico = new ServicoDeCirculacao(
      new RepositorioDeMembrosEmMemoria(),
      new RepositorioDeEmprestimosEmMemoria(),
      acervo,
    );
    await servico.cadastrarMembro("Ana", "ana@email.com");
  });

  it("emprestar marca o livro no acervo pelo contrato", async () => {
    const emprestimo = await servico.emprestar(1, 1);
    assert.equal(emprestimo.livro_id, 1);
    assert.equal(emprestimo.data_devolucao, null);
    assert.equal((await acervo.consultarLivro(1))!.disponivel, false);
    assert.deepEqual(acervo.chamadas, ["marcarEmprestado(1)"]);
  });

  it("não empresta livro indisponível", async () => {
    await servico.emprestar(1, 1);
    await assert.rejects(() => servico.emprestar(1, 1), RegraDeNegocio);
  });

  it("não empresta livro inexistente", async () => {
    await assert.rejects(() => servico.emprestar(99, 1), NaoEncontrado);
  });

  it("não empresta para membro inexistente", async () => {
    await assert.rejects(() => servico.emprestar(1, 99), NaoEncontrado);
  });

  it("devolver libera o livro e não devolve duas vezes", async () => {
    const emprestimo = await servico.emprestar(1, 1);
    const devolvido = await servico.devolver(emprestimo.id);
    assert.notEqual(devolvido.data_devolucao, null);
    assert.equal((await acervo.consultarLivro(1))!.disponivel, true);
    await assert.rejects(() => servico.devolver(emprestimo.id), RegraDeNegocio);
  });

  it("e-mail de membro é único", async () => {
    await assert.rejects(() => servico.cadastrarMembro("Outra Ana", "ana@email.com"), RegraDeNegocio);
  });

  it("contrato da circulação", async () => {
    assert.equal(await servico.livroEstaEmprestado(1), false);
    await servico.emprestar(1, 1);
    assert.equal(await servico.livroEstaEmprestado(1), true);
    const resumo = await servico.listarEmprestimosDoMembro(1);
    assert.equal(resumo.length, 1);
    assert.equal(resumo[0].ativo, true);
  });
});
