import { arred2, brl, fmtHoras, fmtNum, fmtData } from "../lib/format.js";

/* Todos os cálculos do painel ficam aqui, num lugar só. */

export const ativos = (lista) => lista.filter((x) => !x.excluidoEm);
const soma = (lista, f) => arred2(lista.reduce((a, x) => a + (Number(typeof f === "function" ? f(x) : x[f]) || 0), 0));
const noPeriodo = (data, periodo) => periodo === "tudo" || (data || "").startsWith(periodo);

export const CONTAS = { dinheiro: "Dinheiro", pan: "Banco Pan" };
export const MEIOS = { dinheiro: "Dinheiro", pix: "Pix", cartao: "Cartão", misto: "Dividido" };

/* Como o serviço foi pago, em texto curto. */
export function textoPagamento(s) {
  const din = Number(s.valorDinheiro ?? s.valor_dinheiro) || 0;
  const pan = Number(s.valorPan ?? s.valor_pan) || 0;
  const meio = s.meio;
  if (din > 0 && pan > 0) return `Dinheiro ${brl(din)} + Pan ${brl(pan)}`;
  if (din > 0) return "Dinheiro";
  if (pan > 0) return meio === "cartao" ? "Banco Pan · cartão" : meio === "pix" ? "Banco Pan · Pix" : "Banco Pan";
  return "";
}

/* Números do topo. Recebido e despesas respeitam o período; "a receber" é sempre tudo que está em aberto. */
export function calcularResumo({ servicos, despesas }, periodo) {
  const sv = ativos(servicos);
  const pagos = sv.filter((s) => s.status === "pago" && noPeriodo(s.pagoEm, periodo));
  const abertos = sv.filter((s) => s.status === "a_receber");
  const desp = ativos(despesas).filter((d) => noPeriodo(d.data, periodo));
  const feitos = sv.filter((s) => s.status !== "andamento" && noPeriodo(s.dataFim || s.pagoEm, periodo));
  const recebido = soma(pagos, "valor");
  const despTotal = soma(desp, "valor");
  return {
    recebido, qtdPagos: pagos.length,
    aReceber: soma(abertos, "valor"), qtdAbertos: abertos.length,
    despTotal, qtdDesp: desp.length,
    lucro: arred2(recebido - despTotal),
    horas: soma(feitos, "horas"), qtdServicos: feitos.length,
    horasSemCobranca: soma(feitos.filter((s) => s.status === "sem_cobranca"), "horas"),
  };
}

/* Saldo de cada conta (desde o começo) e com quem está o dinheiro em espécie. */
export function calcularSaldos({ servicos, despesas, depositos }) {
  const pagos = ativos(servicos).filter((s) => s.status === "pago");
  const desp = ativos(despesas);
  const deps = ativos(depositos);
  const dinheiro = arred2(
    soma(pagos, "valorDinheiro") - soma(desp.filter((d) => d.conta === "dinheiro"), "valor") - soma(deps, "valor")
  );
  const pan = arred2(soma(pagos, "valorPan") - soma(desp.filter((d) => d.conta === "pan"), "valor") + soma(deps, "valor"));

  const pessoas = new Map();
  const somar = (nome, v) => {
    const k = (nome || "").trim() || "Não informado";
    pessoas.set(k, arred2((pessoas.get(k) || 0) + v));
  };
  pagos.forEach((s) => s.valorDinheiro && somar(s.recebidoPor, s.valorDinheiro));
  desp.filter((d) => d.conta === "dinheiro").forEach((d) => somar(d.responsavel, -d.valor));
  deps.forEach((d) => somar(d.responsavel, -d.valor));
  const comQuem = [...pessoas.entries()]
    .filter(([, v]) => Math.abs(v) >= 0.01)
    .map(([nome, valor]) => ({ nome, valor }))
    .sort((a, b) => b.valor - a.valor);

  return { dinheiro, pan, total: arred2(dinheiro + pan), comQuem };
}

/* Entradas e saídas de cada conta, da mais nova para a mais antiga. */
export function calcularMovimentos({ servicos, despesas, depositos }) {
  const m = [];
  ativos(servicos).filter((s) => s.status === "pago").forEach((s) =>
    m.push({ chave: `s${s.id}`, data: s.pagoEm, texto: `Recebido de ${s.cliente}`, sub: s.recebidoPor ? `com ${s.recebidoPor}` : "", dinheiro: s.valorDinheiro || 0, pan: s.valorPan || 0 })
  );
  ativos(despesas).filter((d) => d.conta).forEach((d) =>
    m.push({ chave: `d${d.id}`, data: d.data, texto: `Despesa · ${d.categoria}`, sub: d.descricao, dinheiro: d.conta === "dinheiro" ? -d.valor : 0, pan: d.conta === "pan" ? -d.valor : 0 })
  );
  ativos(depositos).forEach((d) =>
    m.push({ chave: `p${d.id}`, id: d.id, deposito: true, data: d.data, texto: "Depósito no Banco Pan", sub: d.responsavel ? `dinheiro que estava com ${d.responsavel}` : "", dinheiro: -d.valor, pan: d.valor })
  );
  return m.sort((a, b) => (b.data || "").localeCompare(a.data || "") || b.chave.localeCompare(a.chave));
}

/* O que precisa de ação: serviços rodando e pagamentos em aberto (mais antigos primeiro). */
export function calcularAtencao(servicos) {
  const sv = ativos(servicos);
  const rodando = sv.filter((s) => s.status === "andamento").sort((a, b) => (a.dataInicio || "").localeCompare(b.dataInicio || ""));
  const abertos = sv.filter((s) => s.status === "a_receber").sort((a, b) => (a.dataFim || "0").localeCompare(b.dataFim || "0"));
  return { rodando, abertos };
}

/* Último número conhecido do horímetro da máquina: o de data mais recente,
   venha de uma leitura anotada ou de um serviço. Pelo dia, não pelo maior
   número, porque o relógio pode ter sido trocado. No mesmo dia vale o que foi
   lançado por último. O horímetro de partida (sistema antigo) só vale se não
   houver nada mais. Devolve { valor, data, fonte, criadoPor } ou null. */
export function ultimoHorimetro(dados) {
  const ok = (v) => v !== null && v !== undefined && !isNaN(v);
  const marcas = [];
  ativos(dados.leituras || []).forEach((l) => {
    if (ok(l.valor)) marcas.push({ valor: l.valor, data: l.data, quando: l.criadoEm || "", fonte: "leitura", criadoPor: l.criadoPor });
  });
  ativos(dados.servicos || []).forEach((s) => {
    const quando = s.criadoEm || "";
    if (ok(s.horimetroInicial) && s.dataInicio) marcas.push({ valor: s.horimetroInicial, data: s.dataInicio, quando, fonte: "servico", criadoPor: s.criadoPor, ordem: 0 });
    if (ok(s.horimetroFinal)) marcas.push({ valor: s.horimetroFinal, data: s.dataFim || s.dataInicio, quando, fonte: "servico", criadoPor: s.criadoPor, ordem: 1 });
  });
  const validas = marcas.filter((m) => m.data);
  if (validas.length) {
    validas.sort((x, y) => y.data.localeCompare(x.data) || y.quando.localeCompare(x.quando) || (y.ordem ?? 0) - (x.ordem ?? 0));
    const { valor, data, fonte, criadoPor } = validas[0];
    return { valor, data, fonte, criadoPor };
  }
  if (ok(dados.horimetroBase)) return { valor: dados.horimetroBase, data: null, fonte: "partida", criadoPor: null };
  return null;
}

/* Cliente que não paga: marcado no cadastro, ou cujo último serviço terminado
   foi sem cobrança. "ignorarId" deixa de fora o serviço que está sendo editado. */
export function clienteNaoCobra(dados, nome, ignorarId = null) {
  const n = (nome || "").trim().toLowerCase();
  if (!n) return false;
  if ((dados.cadastro || []).some((k) => (k.nome || "").trim().toLowerCase() === n && k.sem_cobranca)) return true;
  const u = ativos(dados.servicos)
    .filter((s) => s.cliente.trim().toLowerCase() === n && s.status !== "andamento" && s.id !== ignorarId)
    .sort((a, b) => (b.dataFim || b.dataInicio || "").localeCompare(a.dataFim || a.dataInicio || "") || b.id - a.id)[0];
  return u?.status === "sem_cobranca";
}

export function resumoClientes(servicos, cadastro = []) {
  const mapa = new Map();
  cadastro.forEach((k) => {
    const nome = (k.nome || "").trim();
    if (nome) mapa.set(nome.toLowerCase(), { nome, id: k.id, semCobranca: !!k.sem_cobranca, qtd: 0, horas: 0, pago: 0, aberto: 0, ultimo: "", contato: [k.telefone, k.cidade].filter(Boolean).join(" · ") });
  });
  ativos(servicos).forEach((s) => {
    const k = s.cliente.trim().toLowerCase();
    const c = mapa.get(k) || { nome: s.cliente.trim(), qtd: 0, horas: 0, pago: 0, aberto: 0, ultimo: "", contato: "" };
    c.qtd += 1;
    c.horas = arred2(c.horas + (s.horas || 0));
    if (s.status === "pago") c.pago = arred2(c.pago + s.valor);
    if (s.status === "a_receber") c.aberto = arred2(c.aberto + s.valor);
    const d = s.dataFim || s.dataInicio || s.pagoEm || "";
    if (d > c.ultimo) c.ultimo = d;
    mapa.set(k, c);
  });
  return [...mapa.values()].sort((a, b) => (b.ultimo || "").localeCompare(a.ultimo || "") || a.nome.localeCompare(b.nome));
}

export function nomesConhecidos({ servicos, despesas, depositos, perfis }) {
  const set = new Set((perfis || []).filter((p) => p.ativo !== false && p.id !== "demo").map((p) => p.nome));
  ativos(servicos).forEach((s) => s.recebidoPor && set.add(s.recebidoPor.trim()));
  ativos(despesas).forEach((d) => d.responsavel && set.add(d.responsavel.trim()));
  ativos(depositos).forEach((d) => d.responsavel && set.add(d.responsavel.trim()));
  return [...set].filter(Boolean);
}

/* Meses que têm algum movimento, do mais novo para o mais antigo. */
export function mesesComDados({ servicos, despesas }, atual) {
  const set = new Set([atual]);
  ativos(servicos).forEach((s) => [s.pagoEm, s.dataFim, s.dataInicio].forEach((d) => d && set.add(d.slice(0, 7))));
  ativos(despesas).forEach((d) => d.data && set.add(d.data.slice(0, 7)));
  return [...set].sort().reverse();
}

/* ---------------- Histórico em frases ---------------- */
const ROTULOS = {
  cliente: "cliente", data_inicio: "data de início", data_fim: "data de fim", horimetro_inicial: "horímetro inicial",
  horimetro_final: "horímetro final", horas: "horas", valor_hora: "valor da hora", valor: "valor", recebido_por: "recebido por",
  indicado_por: "indicado por", obs: "observação", pago_em: "data do pagamento", valor_dinheiro: "valor em dinheiro",
  valor_pan: "valor no Pan", meio: "forma de pagamento", categoria: "categoria", descricao: "descrição", conta: "conta",
  responsavel: "responsável", data: "data",
};
const IGNORAR = new Set(["atualizado_em", "criado_em", "criado_por", "id", "excluido_em", "excluido_por", "status", "importacao_id"]);

function camposAlterados(a = {}, d = {}) {
  return Object.keys(d).filter((k) => !IGNORAR.has(k) && JSON.stringify(a[k] ?? null) !== JSON.stringify(d[k] ?? null)).map((k) => ROTULOS[k] || k);
}

/* Devolve [ação, destaque, detalhe] para montar a frase. */
export function descreverEvento(e) {
  const a = e.antes || {};
  const d = e.depois || {};
  if (e.tabela === "servicos") {
    const cli = d.cliente || a.cliente || "serviço";
    if (e.acao === "criou") {
      if (d.status === "andamento") return ["iniciou o serviço de", cli, `horímetro ${fmtNum(d.horimetro_inicial)}`];
      if (d.status === "sem_cobranca") return [d.importacao_id ? "importou o serviço de" : "cadastrou o serviço de", cli, `${fmtHoras(d.horas)} · sem cobrança`];
      return [d.importacao_id ? "importou o serviço de" : "cadastrou o serviço de", cli, `${brl(d.valor)} · ${d.status === "pago" ? "pago, " + textoPagamento(d) : "a receber"}`];
    }
    if (e.acao === "excluiu") return ["excluiu o serviço de", cli, a.valor ? brl(a.valor) : ""];
    if (e.acao === "restaurou") return ["restaurou o serviço de", cli, ""];
    if (e.acao === "apagou") return ["apagou o serviço de", cli, ""];
    if (a.status === "andamento" && d.status === "sem_cobranca") return ["finalizou sem cobrança o serviço de", cli, fmtHoras(d.horas)];
    if (a.status !== "sem_cobranca" && d.status === "sem_cobranca") return ["marcou sem cobrança o serviço de", cli, fmtHoras(d.horas)];
    if (a.status === "sem_cobranca" && d.status !== "sem_cobranca" && d.status !== "andamento") return ["passou a cobrar o serviço de", cli, brl(d.valor)];
    if (a.status === "andamento" && d.status !== "andamento")
      return ["finalizou o serviço de", cli, `${fmtHoras(d.horas)} · ${brl(d.valor)}${d.status === "pago" ? " · pago" : ""}`];
    if (a.status !== "pago" && d.status === "pago") return ["recebeu o pagamento de", cli, `${brl(d.valor)} · ${textoPagamento(d)}`];
    if (a.status === "pago" && d.status !== "pago") return ["desfez o recebimento de", cli, ""];
    const campos = camposAlterados(a, d);
    return ["editou o serviço de", cli, campos.length ? campos.join(", ") : ""];
  }
  if (e.tabela === "despesas") {
    const cat = d.categoria || a.categoria;
    if (e.acao === "criou") return [d.importacao_id ? "importou a despesa" : "lançou a despesa", cat, brl(d.valor)];
    if (e.acao === "excluiu") return ["excluiu a despesa", cat, brl(a.valor)];
    if (e.acao === "restaurou") return ["restaurou a despesa", cat, brl(d.valor)];
    return ["editou a despesa", cat, camposAlterados(a, d).join(", ")];
  }
  if (e.tabela === "depositos") {
    if (e.acao === "criou") return ["depositou no Banco Pan", brl(d.valor), d.responsavel ? `dinheiro que estava com ${d.responsavel}` : ""];
    if (e.acao === "excluiu") return ["cancelou o depósito de", brl(a.valor), ""];
    return ["alterou um depósito", brl(d.valor), ""];
  }
  if (e.tabela === "leituras_horimetro" || e.tabela === "leituras") {
    const quando = (x) => (x.data ? `em ${fmtData(x.data)}` : "");
    if (e.acao === "criou") return ["anotou o horímetro", fmtNum(d.valor), quando(d)];
    if (e.acao === "excluiu") return ["excluiu a leitura do horímetro", fmtNum(a.valor), quando(a)];
    if (e.acao === "restaurou") return ["restaurou a leitura do horímetro", fmtNum(d.valor), quando(d)];
    return ["editou a leitura do horímetro", fmtNum(d.valor), quando(d)];
  }
  if (e.tabela === "config") {
    if (a.valor_hora !== d.valor_hora) return ["alterou o valor da hora", `${brl(a.valor_hora)} → ${brl(d.valor_hora)}`, ""];
    return ["definiu o horímetro de partida", fmtNum(d.horimetro_base), ""];
  }
  if (e.tabela === "clientes") {
    const nome = d.nome || a.nome;
    if (e.acao === "criou") return [d.importacao_id ? "importou o cliente" : "cadastrou o cliente", nome, [d.telefone, d.cidade].filter(Boolean).join(" · ")];
    if (e.acao === "excluiu") return ["excluiu o cliente", nome, ""];
    if (e.acao === "restaurou") return ["restaurou o cliente", nome, ""];
    if (!a.sem_cobranca && d.sem_cobranca) return ["marcou para não cobrar o cliente", nome, ""];
    if (a.sem_cobranca && !d.sem_cobranca) return ["voltou a cobrar o cliente", nome, ""];
    return ["editou o cliente", nome, camposAlterados(a, d).join(", ")];
  }
  if (e.tabela === "importacoes") {
    if (e.acao === "criou") return ["importou o arquivo", d.arquivo, `${d.quantidade} ${d.tipo === "despesas" ? "despesas" : "serviços"}`];
    return ["desfez a importação de", d.arquivo || a.arquivo, ""];
  }
  if (e.tabela === "usuarios") {
    if (e.acao === "criou") return ["criou o usuário", d.nome, `${d.usuario} · ${d.papel === "admin" ? "administrador" : "equipe"}`];
    if (e.acao === "trocou a senha") return ["trocou a senha de", d.nome, ""];
    if (e.acao === "definiu senha provisória de") return ["definiu senha provisória de", d.nome, ""];
    const partes = [d.ativo === false && "desativou", d.ativo === true && "ativou", d.papel && (d.papel === "admin" ? "virou administrador" : "virou equipe")].filter(Boolean);
    return ["alterou o acesso de", d.nome, partes.join(", ")];
  }
  return [e.acao, e.tabela, ""];
}

export const periodoTexto = (s) =>
  s.dataInicio && s.dataFim && s.dataInicio !== s.dataFim
    ? `${fmtData(s.dataInicio)} → ${fmtData(s.dataFim)}`
    : fmtData(s.dataFim || s.dataInicio || s.pagoEm);
