const TAXA_PADRAO = 250; // valor da hora usado na planilha

/* Serviços vindos da planilha. O valor é derivado das horas × taxa padrão. */
const REGISTROS = [
  { cliente: "Rogerio", horas: 1.4, forma: "Pix", data: "2026-07-22", recebidoPor: "", indicadoPor: "", obs: "" },
  { cliente: "Alan", horas: 0.4, forma: "Pix", data: "2026-07-13", recebidoPor: "", indicadoPor: "", obs: "" },
  { cliente: "Lider", horas: 0.8, forma: "Pix", data: "2026-07-14", recebidoPor: "", indicadoPor: "", obs: "" },
  { cliente: "Rafaela", horas: 0.7, forma: "Misto", data: "2026-07-17", recebidoPor: "Jurandir", indicadoPor: "", obs: "R$100 em dinheiro + R$75 no Pix" },
  { cliente: "Nilton", horas: 5.0, forma: "Cartão", data: "2026-07-20", recebidoPor: "", indicadoPor: "", obs: "" },
  { cliente: "Edmilson", horas: 4.4, forma: "Dinheiro", data: "2026-07-21", recebidoPor: "Erica", indicadoPor: "", obs: "" },
  { cliente: "Thiago", horas: 0.3, forma: "Pix", data: "2026-07-22", recebidoPor: "", indicadoPor: "", obs: "" },
  { cliente: "Vizinho do Nilton", horas: 1.0, forma: "Dinheiro", data: "2026-07-22", recebidoPor: "Erica", indicadoPor: "", obs: "" },
  { cliente: "Alailton", horas: 0.6, forma: "Pix", data: "2026-07-23", recebidoPor: "", indicadoPor: "", obs: "" },
  { cliente: "Marcelo", horas: 2.3, forma: "", data: "", recebidoPor: "", indicadoPor: "", obs: "" },
  { cliente: "Rone", horas: 0.5, forma: "Dinheiro", data: "2026-07-24", recebidoPor: "Jurandir", indicadoPor: "", obs: "" },
  { cliente: "Juscilene", horas: 2.8, forma: "Pix", data: "2026-07-25", recebidoPor: "", indicadoPor: "Rogerio", obs: "" },
  { cliente: "Dinamar", horas: 1.0, forma: "Pix", data: "2026-08-01", recebidoPor: "", indicadoPor: "Rogerio", obs: "" },
  { cliente: "Thiago", horas: 1.3, forma: "", data: "", recebidoPor: "", indicadoPor: "", obs: "" },
  { cliente: "Nilton", horas: 1.7, forma: "", data: "", recebidoPor: "", indicadoPor: "", obs: "" },
  { cliente: "Clodoaldo", horas: 1.3, forma: "Pix", data: "2026-07-31", recebidoPor: "", indicadoPor: "", obs: "" },
  { cliente: "Ricardo", horas: 6.4, forma: "", data: "", recebidoPor: "", indicadoPor: "", obs: "" },
  { cliente: "Daiana", horas: 2.0, forma: "Dinheiro", data: "2026-07-31", recebidoPor: "Erica", indicadoPor: "", obs: "" },
];

export const SEED_SERVICOS = REGISTROS.map((s, i) => ({
  id: i + 1,
  valor: Math.round(s.horas * TAXA_PADRAO),
  ...s,
}));
