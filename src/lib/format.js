/* Formatação e leitura de números/datas no padrão brasileiro. */

export const brl = (n) =>
  (Number(n) || 0).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });

export const fmtNum = (n, casas = 1) =>
  n === null || n === undefined || n === ""
    ? "—"
    : Number(n).toLocaleString("pt-BR", { minimumFractionDigits: casas, maximumFractionDigits: casas });

export const fmtHoras = (h) => (h === null || h === undefined ? "—" : `${fmtNum(h, 1)} h`);

export const fmtData = (iso) => (iso ? new Date(iso + "T00:00:00").toLocaleDateString("pt-BR") : "—");

export const fmtDataCurta = (iso) =>
  iso ? new Date(iso + "T00:00:00").toLocaleDateString("pt-BR", { day: "2-digit", month: "2-digit" }) : "—";

/* Data de hoje no fuso do aparelho (AAAA-MM-DD). */
export const hoje = () => {
  const d = new Date();
  return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
};

export const mesAtual = () => hoje().slice(0, 7);

const MESES = ["janeiro", "fevereiro", "março", "abril", "maio", "junho", "julho", "agosto", "setembro", "outubro", "novembro", "dezembro"];
export const nomeMes = (aaaamm) => {
  const [a, m] = aaaamm.split("-");
  return `${MESES[Number(m) - 1]} de ${a}`;
};

export const diasDesde = (iso) => {
  if (!iso) return null;
  const ms = new Date(hoje() + "T00:00:00") - new Date(iso + "T00:00:00");
  return Math.round(ms / 86400000);
};

export const textoDias = (d) => (d === null ? "sem data" : d <= 0 ? "hoje" : d === 1 ? "ontem" : `há ${d} dias`);

/* "hoje, 10:42" / "ontem, 17:03" / "30/07, 14:51" */
export function fmtQuando(ts) {
  const d = new Date(ts);
  const hora = d.toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" });
  const local = new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
  const dias = diasDesde(local);
  if (dias === 0) return `hoje, ${hora}`;
  if (dias === 1) return `ontem, ${hora}`;
  return `${d.toLocaleDateString("pt-BR", { day: "2-digit", month: "2-digit", year: dias > 300 ? "2-digit" : undefined })}, ${hora}`;
}

/* Lê número digitado do jeito brasileiro: "1.234,5", "1234,5", "1234.5", "R$ 1.600,00".
   Vazio -> null. Inválido -> NaN. */
export function lerNumero(txt) {
  if (txt === null || txt === undefined) return null;
  if (typeof txt === "number") return Number.isFinite(txt) ? txt : NaN;
  let s = String(txt).trim().replace(/R\$|\s/gi, "");
  if (s === "") return null;
  if (s.includes(",")) s = s.replace(/\./g, "").replace(",", ".");
  else if (/^\d{1,3}(\.\d{3})+$/.test(s)) s = s.replace(/\./g, "");
  const n = Number(s);
  return Number.isFinite(n) ? n : NaN;
}

/* Lê data "dd/mm/aaaa", "dd/mm/aa", "aaaa-mm-dd" ou número serial do Excel. Inválida -> NaN. */
export function lerData(v) {
  if (v === null || v === undefined || v === "") return null;
  if (v instanceof Date) return isNaN(v) ? NaN : new Date(v.getTime() - v.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
  if (typeof v === "number") {
    const d = new Date(Date.UTC(1899, 11, 30) + v * 86400000);
    return isNaN(d) ? NaN : d.toISOString().slice(0, 10);
  }
  const s = String(v).trim();
  let a, m, d;
  let r = s.match(/^(\d{4})-(\d{1,2})-(\d{1,2})/);
  if (r) [, a, m, d] = r;
  else if ((r = s.match(/^(\d{1,2})[/.-](\d{1,2})[/.-](\d{2,4})$/))) [, d, m, a] = r;
  else return NaN;
  if (a.length === 2) a = "20" + a;
  const iso = `${a}-${String(m).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
  const t = new Date(iso + "T00:00:00");
  return isNaN(t) || t.getDate() !== Number(d) ? NaN : iso;
}

export const arred2 = (n) => Math.round((Number(n) + Number.EPSILON) * 100) / 100;

/* Para preencher campos de texto a partir de números. */
export const paraCampo = (n, casas) =>
  n === null || n === undefined ? "" : casas === undefined ? String(n).replace(".", ",") : fmtNum(n, casas);

export const primeiroNome = (nome = "") => nome.trim().split(/\s+/)[0] || nome;
