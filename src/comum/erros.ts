/**
 * OBJETOS COMPARTILHADOS — erros de negócio usados pelos dois módulos.
 *
 * Os módulos lançam estes erros sem saber de HTTP. Quem traduz para
 * 404 / 409 é o main.ts (a borda do sistema).
 */
export class NaoEncontrado extends Error {
  constructor(mensagem: string) {
    super(mensagem);
    this.name = "NaoEncontrado";
  }
}

export class RegraDeNegocio extends Error {
  constructor(mensagem: string) {
    super(mensagem);
    this.name = "RegraDeNegocio";
  }
}
