/* Formatação pt-BR. */
export const brl = (n) => (n || 0).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });

export const fmtData = (iso) => (iso ? new Date(iso + "T00:00:00").toLocaleDateString("pt-BR") : "—");

export const fmtHoras = (h) =>
  `${(h || 0).toLocaleString("pt-BR", { minimumFractionDigits: 1, maximumFractionDigits: 1 })} h`;

export const hoje = () => new Date().toISOString().slice(0, 10);

/* Próximo id livre de uma lista. */
export const proximoId = (lista) => Math.max(0, ...lista.map((x) => x.id)) + 1;
