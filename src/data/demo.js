import { TAXA_PADRAO } from "./constantes.js";

/* Dados fictícios da conta demo. Nada aqui é real. */
const REGISTROS = [
  { cliente: "Cliente Exemplo A", horas: 2.0, forma: "Pix", data: "2026-07-10", recebidoPor: "", indicadoPor: "", obs: "" },
  { cliente: "Cliente Exemplo B", horas: 1.5, forma: "Dinheiro", data: "2026-07-12", recebidoPor: "Operador 1", indicadoPor: "", obs: "" },
  { cliente: "Cliente Exemplo C", horas: 3.2, forma: "Cartão", data: "2026-07-15", recebidoPor: "", indicadoPor: "Cliente Exemplo A", obs: "" },
  { cliente: "Cliente Exemplo D", horas: 0.8, forma: "Misto", data: "2026-07-18", recebidoPor: "Operador 2", indicadoPor: "", obs: "R$100 em dinheiro + R$100 no Pix" },
  { cliente: "Cliente Exemplo E", horas: 4.0, forma: "Pix", data: "2026-07-21", recebidoPor: "", indicadoPor: "", obs: "" },
  { cliente: "Cliente Exemplo F", horas: 1.2, forma: "", data: "", recebidoPor: "", indicadoPor: "", obs: "" },
  { cliente: "Cliente Exemplo G", horas: 2.5, forma: "", data: "", recebidoPor: "", indicadoPor: "", obs: "" },
];

export const DEMO_SERVICOS = REGISTROS.map((s, i) => ({
  id: i + 1,
  valor: Math.round(s.horas * TAXA_PADRAO),
  ...s,
}));

export const DEMO_DESPESAS = [
  { id: 1, data: "2026-07-11", categoria: "Diesel", descricao: "Abastecimento (exemplo)", valor: 350 },
  { id: 2, data: "2026-07-20", categoria: "Peças", descricao: "Troca de mangueira (exemplo)", valor: 220 },
];
