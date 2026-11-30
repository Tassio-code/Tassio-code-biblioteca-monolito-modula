/** Regras do acervo, sem banco. */
import assert from "node:assert/strict";
import { beforeEach, describe, it } from "node:test";

import { ServicoDoAcervo } from "../src/acervo/servico";
import { NaoEncontrado, RegraDeNegocio } from "../src/comum/erros";
import { RepositorioDeLivrosEmMemoria } from "./falsos";

describe("ServicoDoAcervo", () => {
  let servico: ServicoDoAcervo;

  beforeEach(async () => {
    servico = new ServicoDoAcervo(new RepositorioDeLivrosEmMemoria());
    await servico.cadastrar("Dom Casmurro", "Machado de Assis");
  });

  it("consultar devolve um resumo, não a linha da tabela", async () => {
    const resumo = await servico.consultarLivro(1);
    assert.equal(resumo!.titulo, "Dom Casmurro");
    assert.equal(resumo!.disponivel, true);
    assert.equal("autor" in resumo!, false); // o DTO expõe só o que o contrato promete
  });

  it("marcar emprestado duas vezes viola regra", async () => {
    await servico.marcarEmprestado(1);
    await assert.rejects(() => servico.marcarEmprestado(1), RegraDeNegocio);
  });

  it("livro inexistente", async () => {
    assert.equal(await servico.consultarLivro(99), null);
    await assert.rejects(() => servico.marcarEmprestado(99), NaoEncontrado);
  });
});
