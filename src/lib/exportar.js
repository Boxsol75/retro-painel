import { fmtData, hoje } from "./format.js";
import { ativos, textoPagamento } from "../dados/calculos.js";

/* Gera CSV que o Excel brasileiro abre direto (separador ; e vírgula decimal). */
const celula = (v) => {
  const t = v === null || v === undefined ? "" : String(v);
  return /[;"\r\n]/.test(t) ? `"${t.replace(/"/g, '""')}"` : t;
};
const n = (v) => (v === null || v === undefined || v === "" ? "" : String(v).replace(".", ","));
const d = (iso) => (iso ? fmtData(iso) : "");

function baixar(nome, cabecalho, linhas) {
  const texto = "﻿" + [cabecalho, ...linhas].map((l) => l.map(celula).join(";")).join("\r\n") + "\r\n";
  const url = URL.createObjectURL(new Blob([texto], { type: "text/csv;charset=utf-8" }));
  const a = Object.assign(document.createElement("a"), { href: url, download: nome });
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

const SITUACAO = { andamento: "Em andamento", a_receber: "A receber", pago: "Pago", sem_cobranca: "Sem cobrança" };
const MEIO = { dinheiro: "Dinheiro", pix: "Pix", cartao: "Cartão", misto: "Misto" };

/* Mesmo formato do modelo de importação: dá para exportar e importar de volta. */
export const CABECALHO_SERVICOS = ["Cliente", "Data início", "Data fim", "Horímetro inicial", "Horímetro final", "Horas", "Valor da hora", "Valor", "Situação", "Dinheiro", "Banco Pan", "Meio", "Pago em", "Recebido por", "Indicado por", "Observação"];
export const CABECALHO_DESPESAS = ["Data", "Categoria", "Descrição", "Valor", "Conta", "Responsável"];

export function exportarServicos(servicos, nomes) {
  const linhas = ativos(servicos).map((s) => [
    s.cliente, d(s.dataInicio), d(s.dataFim), n(s.horimetroInicial), n(s.horimetroFinal), n(s.horas), n(s.valorHora), n(s.valor),
    SITUACAO[s.status], n(s.valorDinheiro), n(s.valorPan), MEIO[s.meio] || "", d(s.pagoEm), s.recebidoPor, s.indicadoPor, s.obs,
  ]);
  baixar(`servicos-${hoje()}.csv`, CABECALHO_SERVICOS, linhas);
  return linhas.length;
}

export function exportarDespesas(despesas) {
  const linhas = ativos(despesas).map((x) => [d(x.data), x.categoria, x.descricao, n(x.valor), x.conta === "pan" ? "Banco Pan" : x.conta === "dinheiro" ? "Dinheiro" : "", x.responsavel]);
  baixar(`despesas-${hoje()}.csv`, CABECALHO_DESPESAS, linhas);
  return linhas.length;
}

export function exportarHistorico(historico, descrever) {
  const linhas = historico.map((e) => {
    const [acao, alvo, extra] = descrever(e);
    return [new Date(e.quando).toLocaleString("pt-BR"), e.usuarioNome, `${acao} ${alvo}`.trim(), extra];
  });
  baixar(`historico-${hoje()}.csv`, ["Quando", "Quem", "O que fez", "Detalhe"], linhas);
  return linhas.length;
}

export function baixarModelo(tipo) {
  if (tipo === "despesas") {
    baixar("modelo-despesas.csv", CABECALHO_DESPESAS, [["05/08/2026", "Diesel", "Abastecimento", "400,00", "Dinheiro", "Erica"]]);
  } else {
    baixar("modelo-servicos.csv", CABECALHO_SERVICOS, [
      ["João da Silva", "05/08/2026", "05/08/2026", "1234,5", "1236,8", "", "250", "", "Pago", "", "575,00", "Pix", "05/08/2026", "", "", ""],
      ["Maria Souza", "06/08/2026", "06/08/2026", "", "", "2", "250", "", "A receber", "", "", "", "", "", "", ""],
    ]);
  }
}

export { textoPagamento };
