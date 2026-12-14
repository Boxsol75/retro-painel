import { arred2, hoje, lerData, lerNumero } from "./format.js";

/* =====================================================================
   Leitura de arquivos (CSV, Excel, PDF) -> tabela de textos (linhas x colunas)
   ===================================================================== */

const LIMITE_MB = 10;

export async function lerArquivo(arquivo) {
  if (arquivo.size > LIMITE_MB * 1024 * 1024) throw new Error(`Arquivo muito grande (máximo ${LIMITE_MB} MB).`);
  const nome = arquivo.name.toLowerCase();
  if (nome.endsWith(".csv") || nome.endsWith(".txt") || arquivo.type === "text/csv") return { tipo: "CSV", linhas: lerCsv(await lerTexto(arquivo)) };
  if (nome.endsWith(".xlsx")) {
    const { default: lerXlsx } = await import("read-excel-file");
    const linhas = await lerXlsx(arquivo);
    return { tipo: "Excel", linhas: linhas.map((l) => l.map((c) => (c === null || c === undefined ? "" : c))) };
  }
  if (nome.endsWith(".xls")) throw new Error("Arquivo .xls antigo: abra no Excel e salve como .xlsx ou .csv.");
  if (nome.endsWith(".pdf") || arquivo.type === "application/pdf") return { tipo: "PDF", linhas: await lerPdf(arquivo) };
  throw new Error("Formato não aceito. Use CSV, Excel (.xlsx) ou PDF.");
}

/* Tenta UTF-8; se aparecerem caracteres quebrados, lê como Windows-1252 (Excel antigo). */
async function lerTexto(arquivo) {
  const buf = await arquivo.arrayBuffer();
  let t = new TextDecoder("utf-8").decode(buf);
  if (t.includes("�")) t = new TextDecoder("windows-1252").decode(buf);
  return t.replace(/^﻿/, "");
}

export function lerCsv(texto) {
  const primeira = texto.split(/\r?\n/).find((l) => l.trim()) || "";
  const contar = (ch) => primeira.split(ch).length - 1;
  const sep = [";", "\t", ","].sort((a, b) => contar(b) - contar(a))[0];
  const linhas = [];
  let linha = [], cel = "", aspas = false;
  for (let i = 0; i < texto.length; i++) {
    const c = texto[i];
    if (aspas) {
      if (c === '"' && texto[i + 1] === '"') { cel += '"'; i++; }
      else if (c === '"') aspas = false;
      else cel += c;
    } else if (c === '"') aspas = true;
    else if (c === sep) { linha.push(cel); cel = ""; }
    else if (c === "\n" || c === "\r") {
      if (c === "\r" && texto[i + 1] === "\n") i++;
      linha.push(cel); linhas.push(linha); linha = []; cel = "";
    } else cel += c;
  }
  if (cel !== "" || linha.length) { linha.push(cel); linhas.push(linha); }
  return linhas.map((l) => l.map((c) => c.trim())).filter((l) => l.some((c) => c !== ""));
}

/* PDF: junta os textos por linha (mesma altura) e separa colunas pelos espaços maiores.
   Funciona bem com PDFs gerados por planilha/sistema; PDF escaneado (foto) não tem texto. */
async function lerPdf(arquivo) {
  const pdfjs = await import("pdfjs-dist");
  const worker = await import("pdfjs-dist/build/pdf.worker.min.mjs?url");
  pdfjs.GlobalWorkerOptions.workerSrc = worker.default;
  const doc = await pdfjs.getDocument({ data: new Uint8Array(await arquivo.arrayBuffer()), isEvalSupported: false }).promise;
  const linhas = [];
  for (let p = 1; p <= doc.numPages; p++) {
    const pagina = await doc.getPage(p);
    const { items } = await pagina.getTextContent();
    const grupos = [];
    for (const it of items) {
      if (!it.str || !it.str.trim()) continue;
      const y = it.transform[5], x = it.transform[4], alt = Math.abs(it.transform[3]) || 10;
      let g = grupos.find((gr) => Math.abs(gr.y - y) < alt * 0.5);
      if (!g) grupos.push((g = { y, itens: [] }));
      g.itens.push({ x, fim: x + (it.width || it.str.length * alt * 0.5), t: it.str, alt });
    }
    grupos.sort((a, b) => b.y - a.y);
    for (const g of grupos) {
      g.itens.sort((a, b) => a.x - b.x);
      const cels = [];
      let atual = null;
      for (const it of g.itens) {
        if (atual && it.x - atual.fim < it.alt * 1.2) {
          atual.t += (it.x - atual.fim > it.alt * 0.15 ? " " : "") + it.t;
          atual.fim = it.fim;
        } else {
          atual = { t: it.t, fim: it.fim };
          cels.push(atual);
        }
      }
      linhas.push(cels.map((c) => c.t.trim()));
    }
  }
  if (linhas.length === 0) throw new Error("Não encontrei texto neste PDF. Se for foto/escaneado, não dá para ler: use CSV ou Excel.");
  return linhas;
}

/* =====================================================================
   Reconhecer colunas
   ===================================================================== */

const norm = (t) => String(t ?? "").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/[^a-z0-9]/g, "");

export const CAMPOS = {
  servicos: [
    { id: "cliente", nome: "Cliente", obrig: true, apelidos: ["cliente", "nome", "nomedocliente", "clientenome"] },
    { id: "dataInicio", nome: "Data início", apelidos: ["datainicio", "inicio", "data", "datadoservico", "dia"] },
    { id: "dataFim", nome: "Data fim", apelidos: ["datafim", "fim", "termino", "datatermino"] },
    { id: "hi", nome: "Horímetro inicial", apelidos: ["horimetroinicial", "horinicial", "horimetroini", "inicial", "hi"] },
    { id: "hf", nome: "Horímetro final", apelidos: ["horimetrofinal", "horfinal", "final", "hf"] },
    { id: "horas", nome: "Horas", apelidos: ["horas", "hora", "qtdhoras", "horastrabalhadas", "tempo", "h"] },
    { id: "valorHora", nome: "Valor da hora", apelidos: ["valordahora", "valorhora", "taxa", "precohora", "rhora"] },
    { id: "valor", nome: "Valor", apelidos: ["valor", "total", "valortotal", "valordoservico", "rs"] },
    { id: "situacao", nome: "Situação", apelidos: ["situacao", "status", "pago", "pagamentostatus"] },
    { id: "dinheiro", nome: "Valor em dinheiro", apelidos: ["dinheiro", "especie", "emdinheiro", "valordinheiro"] },
    { id: "pan", nome: "Valor no Banco Pan", apelidos: ["bancopan", "pan", "banco", "valorpan"] },
    { id: "meio", nome: "Forma de pagamento", apelidos: ["meio", "forma", "formadepagamento", "formapagamento", "pagamento", "pagto"] },
    { id: "pagoEm", nome: "Pago em", apelidos: ["pagoem", "datapagamento", "datadopagamento", "pagamentoem"] },
    { id: "recebidoPor", nome: "Recebido por", apelidos: ["recebidopor", "recebeu", "quemrecebeu"] },
    { id: "indicadoPor", nome: "Indicado por", apelidos: ["indicadopor", "indicacao", "indicou"] },
    { id: "obs", nome: "Observação", apelidos: ["observacao", "obs", "observacoes", "nota", "notas"] },
  ],
  despesas: [
    { id: "data", nome: "Data", obrig: true, apelidos: ["data", "dia", "datadadespesa"] },
    { id: "categoria", nome: "Categoria", apelidos: ["categoria", "tipo", "grupo"] },
    { id: "descricao", nome: "Descrição", apelidos: ["descricao", "historico", "detalhe", "obs", "observacao"] },
    { id: "valor", nome: "Valor", obrig: true, apelidos: ["valor", "total", "rs", "valorpago"] },
    { id: "conta", nome: "Conta", apelidos: ["conta", "pagocom", "forma", "formadepagamento", "meio"] },
    { id: "responsavel", nome: "Responsável", apelidos: ["responsavel", "quempagou", "pagopor"] },
  ],
};

/* Acha a linha de cabeçalho e liga cada coluna a um campo. */
export function detectarColunas(linhas, tipo) {
  const campos = CAMPOS[tipo];
  let melhor = { linha: -1, mapa: {}, acertos: 0 };
  for (let i = 0; i < Math.min(linhas.length, 15); i++) {
    const mapa = {};
    let acertos = 0;
    linhas[i].forEach((cel, col) => {
      const n = norm(cel);
      if (!n) return;
      const campo = campos.find((c) => !Object.values(mapa).includes(c.id) && c.apelidos.includes(n));
      if (campo) { mapa[col] = campo.id; acertos++; }
    });
    if (acertos > melhor.acertos) melhor = { linha: i, mapa, acertos };
  }
  if (melhor.acertos < 2) return { linhaCabecalho: -1, mapa: {} };
  return { linhaCabecalho: melhor.linha, mapa: melhor.mapa };
}

/* =====================================================================
   Converter linhas em serviços / despesas, com erros e avisos por linha
   ===================================================================== */

const MEIOS = [
  [/^(dinheiro|especie|em especie|cash|din)$/, "dinheiro"],
  [/pix/, "pix"],
  [/(cartao|credito|debito|maquininha)/, "cartao"],
  [/(misto|dividido|parcial|mais de uma)/, "misto"],
  [/(pan|banco|transferencia|ted|deposito)/, "pix"],
];
const lerMeio = (t) => {
  const n = String(t ?? "").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().trim();
  if (!n) return null;
  for (const [re, m] of MEIOS) if (re.test(n)) return m;
  return undefined;
};
const lerSituacao = (t) => {
  const n = norm(t);
  if (!n) return null;
  if (/(semcobranca|naocobrar|naocobrado|cortesia|usointerno|usododono|interno|dono)/.test(n)) return "sem_cobranca";
  if (/^(pago|paga|sim|quitado|recebido|ok|s)$/.test(n)) return "pago";
  if (/(areceber|aberto|pendente|nao|naopago|devendo|n)$/.test(n)) return "a_receber";
  if (/(andamento|rodando|emandamento|iniciado)/.test(n)) return "andamento";
  return undefined;
};
const texto = (v) => (v === null || v === undefined ? "" : String(v).trim());
const numero = (v) => (typeof v === "number" ? v : lerNumero(texto(v)));
const data = (v) => (v instanceof Date || typeof v === "number" ? lerData(v) : lerData(texto(v)));
const chaveDup = (cliente, d, valor) => `${norm(cliente)}|${d || ""}|${valor ?? ""}`;

export function converter(linhas, mapa, linhaCabecalho, tipo, ctx) {
  const colDe = Object.fromEntries(Object.entries(mapa).filter(([, c]) => c).map(([col, campo]) => [campo, Number(col)]));
  const pegar = (l, campo) => (colDe[campo] === undefined ? "" : l[colDe[campo]]);
  const resultado = [];
  linhas.forEach((l, i) => {
    if (i <= linhaCabecalho) return;
    if (l.every((c) => texto(c) === "")) return;
    const r = tipo === "servicos" ? converterServico(l, pegar, ctx) : converterDespesa(l, pegar);
    if (r.ignorar) return;
    resultado.push({ ...r, linha: i + 1, incluir: r.erros.length === 0 && !r.duplicado });
  });
  return resultado;
}

function converterServico(l, pegar, { valorHora, existentes }) {
  const erros = [], avisos = [];
  const cliente = texto(pegar(l, "cliente"));
  const totalTxt = norm(cliente);
  if (!cliente) {
    if (l.some((c) => texto(c))) erros.push("Sem nome do cliente.");
    else return { ignorar: true };
  }
  if (/^(total|totais|subtotal|soma)/.test(totalTxt)) return { ignorar: true };

  const dIni = data(pegar(l, "dataInicio")), dFim = data(pegar(l, "dataFim")), dPago = data(pegar(l, "pagoEm"));
  [["Data início", dIni], ["Data fim", dFim], ["Pago em", dPago]].forEach(([n, v]) => Number.isNaN(v) && erros.push(`${n} inválida.`));
  const hi = numero(pegar(l, "hi")), hf = numero(pegar(l, "hf"));
  let horas = numero(pegar(l, "horas"));
  const vhArq = numero(pegar(l, "valorHora"));
  const vh = vhArq !== null && !Number.isNaN(vhArq) && vhArq > 0 ? vhArq : valorHora;
  let valor = numero(pegar(l, "valor"));
  [["Horímetro inicial", hi], ["Horímetro final", hf], ["Horas", horas], ["Valor da hora", vhArq], ["Valor", valor]].forEach(([n, v]) => Number.isNaN(v) && erros.push(`${n} não é número.`));

  if (hi !== null && hf !== null && !Number.isNaN(hi) && !Number.isNaN(hf)) {
    if (hf < hi) erros.push("Horímetro final menor que o inicial.");
    const calc = arred2(hf - hi);
    if (horas !== null && !Number.isNaN(horas) && Math.abs(horas - calc) > 0.05) avisos.push(`Horas do arquivo (${horas}) diferente do horímetro (${calc}); usei o horímetro.`);
    horas = calc;
  }
  let situacao = lerSituacao(pegar(l, "situacao"));
  if (situacao === undefined) { erros.push(`Situação “${texto(pegar(l, "situacao"))}” não reconhecida.`); situacao = null; }
  let meio = lerMeio(pegar(l, "meio"));
  if (meio === undefined) { erros.push(`Forma de pagamento “${texto(pegar(l, "meio"))}” não reconhecida.`); meio = null; }
  let din = numero(pegar(l, "dinheiro")), pan = numero(pegar(l, "pan"));
  if (Number.isNaN(din) || Number.isNaN(pan)) { erros.push("Valor em dinheiro/Pan não é número."); din = pan = null; }

  const andamento = situacao === "andamento" || (situacao === null && hi !== null && hf === null && horas === null && valor === null);
  if (andamento) {
    if (hi === null) erros.push("Serviço em andamento precisa do horímetro inicial.");
    return {
      erros, avisos, duplicado: false,
      dados: { cliente, dataInicio: dIni || hoje(), dataFim: null, horimetroInicial: hi, horimetroFinal: null, horas: null, valorHora: vh, valor: null, status: "andamento", valorDinheiro: null, valorPan: null, meio: null, pagoEm: null, recebidoPor: texto(pegar(l, "recebidoPor")), indicadoPor: texto(pegar(l, "indicadoPor")), obs: texto(pegar(l, "obs")) },
    };
  }

  if (horas === null && valor !== null && !Number.isNaN(valor) && vh) { horas = arred2(valor / vh); avisos.push("Sem horas: calculei pelo valor."); }
  if (horas === null) erros.push("Sem horas (nem horímetro).");
  const valorCalc = horas !== null && !Number.isNaN(horas) ? arred2(horas * vh) : null;
  if (valor === null) valor = valorCalc;
  else if (valorCalc !== null && Math.abs(valor - valorCalc) > 0.01) avisos.push(`Valor do arquivo diferente do cálculo (${valorCalc.toLocaleString("pt-BR", { style: "currency", currency: "BRL" })}); mantive o do arquivo.`);

  const temValores = (din || 0) > 0 || (pan || 0) > 0;
  if (situacao === null) situacao = temValores || meio || dPago ? "pago" : "a_receber";

  let pagamento = { status: "a_receber", valorDinheiro: null, valorPan: null, meio: null, pagoEm: null };
  if (situacao === "sem_cobranca") { pagamento = { ...pagamento, status: "sem_cobranca" }; valor = 0; }
  if (situacao === "pago" && valor !== null && !Number.isNaN(valor)) {
    if (temValores) {
      const d = arred2(din || 0), p = arred2(pan || 0);
      if (Math.abs(d + p - valor) > 0.01) erros.push(`Dinheiro + Pan (${arred2(d + p)}) não fecha com o valor (${valor}).`);
      pagamento = { status: "pago", valorDinheiro: d || null, valorPan: p || null, meio: d && p ? "misto" : d ? "dinheiro" : meio === "cartao" ? "cartao" : "pix" };
    } else if (meio === "dinheiro") pagamento = { status: "pago", valorDinheiro: valor, valorPan: null, meio: "dinheiro" };
    else if (meio === "pix" || meio === "cartao") pagamento = { status: "pago", valorDinheiro: null, valorPan: valor, meio };
    else if (meio === "misto") erros.push("Pagamento misto: informe as colunas de valor em dinheiro e no Pan.");
    else erros.push("Pago, mas sem forma de pagamento (Dinheiro, Pix, Cartão).");
    const pagoEm = dPago || dFim || dIni;
    if (!pagoEm) erros.push("Pago, mas sem nenhuma data.");
    else if (pagoEm > hoje()) erros.push("Data de pagamento no futuro.");
    pagamento.pagoEm = pagoEm || null;
  }
  let inicio = dIni || dFim || pagamento.pagoEm || null;
  let fim = dFim || dIni || pagamento.pagoEm || null;
  if (inicio && fim && fim < inicio) erros.push("Data fim antes da data início.");

  const chave = chaveDup(cliente, pagamento.pagoEm || fim || inicio, valor);
  const duplicado = existentes.has(chave);
  if (duplicado) avisos.push("Parece já estar cadastrado (mesmo cliente, data e valor). Desmarcado.");
  existentes.add(chave);

  return {
    erros, avisos, duplicado,
    dados: {
      cliente, dataInicio: inicio, dataFim: fim, horimetroInicial: hi, horimetroFinal: hf, horas, valorHora: vh, valor,
      ...pagamento, recebidoPor: texto(pegar(l, "recebidoPor")), indicadoPor: texto(pegar(l, "indicadoPor")), obs: texto(pegar(l, "obs")).slice(0, 500),
    },
  };
}

function converterDespesa(l, pegar) {
  const erros = [], avisos = [];
  const d = data(pegar(l, "data"));
  const valor = numero(pegar(l, "valor"));
  const desc = texto(pegar(l, "descricao"));
  if (/^(total|subtotal|soma)/.test(norm(desc)) || /^(total|subtotal)/.test(norm(pegar(l, "categoria")))) return { ignorar: true };
  if (!d) erros.push("Sem data."); else if (Number.isNaN(d)) erros.push("Data inválida.");
  if (valor === null) erros.push("Sem valor."); else if (Number.isNaN(valor) || valor <= 0) erros.push("Valor inválido.");
  const contaTxt = norm(pegar(l, "conta"));
  let conta = null;
  if (contaTxt) {
    if (/(dinheiro|especie)/.test(contaTxt)) conta = "dinheiro";
    else if (/(pan|banco|pix|cartao|debito|credito)/.test(contaTxt)) conta = "pan";
    else avisos.push(`Conta “${texto(pegar(l, "conta"))}” não reconhecida; ficou sem conta.`);
  }
  const categoria = texto(pegar(l, "categoria")) || "Outros";
  return { erros, avisos, duplicado: false, dados: { data: d, categoria: categoria.slice(0, 40), descricao: desc.slice(0, 200), valor: valor !== null && !Number.isNaN(valor) ? arred2(valor) : null, conta, responsavel: texto(pegar(l, "responsavel")) } };
}

export function chavesExistentes(servicos) {
  return new Set(servicos.filter((s) => !s.excluidoEm).map((s) => chaveDup(s.cliente, s.pagoEm || s.dataFim || s.dataInicio, s.valor)));
}
