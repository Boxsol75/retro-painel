import { servicoParaDb, despesaParaDb, depositoParaDb, leituraParaDb } from "./mapa.js";
import { hoje } from "../lib/format.js";

/* Conta de demonstração: dados fictícios, guardados só neste navegador.
   Não tem nenhum acesso ao banco de dados real. */
const CHAVE = "retro-painel:demo:v2";
const USUARIO = { id: "demo", nome: "Visitante", papel: "admin", ativo: true };

const diasAtras = (n) => {
  const d = new Date(hoje() + "T00:00:00");
  d.setDate(d.getDate() - n);
  return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
};

function dadosIniciais() {
  const base = { valorHora: 250, recebidoPor: "", indicadoPor: "", obs: "", criadoPor: "demo", excluidoEm: null, importacaoId: null };
  const pago = (id, cliente, ini, fim, hi, hf, dias, conta, extra = {}) => {
    const horas = Math.round((hf - hi) * 10) / 10;
    const valor = Math.round(horas * 250 * 100) / 100;
    return {
      ...base, id, cliente, dataInicio: diasAtras(ini), dataFim: diasAtras(fim), horimetroInicial: hi, horimetroFinal: hf, horas, valor,
      status: "pago", pagoEm: diasAtras(dias),
      valorDinheiro: conta === "dinheiro" ? valor : null, valorPan: conta === "dinheiro" ? null : valor,
      meio: conta, criadoEm: new Date().toISOString(), ...extra,
    };
  };
  const servicos = [
    pago(1, "Cliente Exemplo A", 20, 20, 1200.0, 1202.0, 20, "pix"),
    pago(2, "Cliente Exemplo B", 17, 17, 1202.0, 1203.5, 16, "dinheiro", { recebidoPor: "Operador 1" }),
    pago(3, "Cliente Exemplo C", 14, 13, 1203.5, 1206.7, 12, "cartao", { indicadoPor: "Cliente Exemplo A" }),
    pago(4, "Cliente Exemplo D", 9, 9, 1206.7, 1207.5, 9, "pix"),
    { ...base, id: 5, cliente: "Cliente Exemplo E", dataInicio: diasAtras(6), dataFim: diasAtras(4), horimetroInicial: 1207.5, horimetroFinal: 1211.5, horas: 4, valor: 1000, status: "a_receber", valorDinheiro: null, valorPan: null, meio: null, pagoEm: null, criadoEm: new Date().toISOString() },
    { ...base, id: 6, cliente: "Cliente Exemplo F", dataInicio: diasAtras(2), dataFim: diasAtras(2), horimetroInicial: 1211.5, horimetroFinal: 1212.7, horas: 1.2, valor: 300, status: "a_receber", valorDinheiro: null, valorPan: null, meio: null, pagoEm: null, criadoEm: new Date().toISOString() },
    { ...base, id: 7, cliente: "Cliente Exemplo G", dataInicio: diasAtras(0), dataFim: null, horimetroInicial: 1212.7, horimetroFinal: null, horas: null, valor: null, status: "andamento", valorDinheiro: null, valorPan: null, meio: null, pagoEm: null, criadoEm: new Date().toISOString() },
  ];
  const despesas = [
    { id: 1, data: diasAtras(15), categoria: "Diesel", descricao: "Abastecimento (exemplo)", valor: 350, conta: "dinheiro", responsavel: "Operador 1", criadoPor: "demo", excluidoEm: null, importacaoId: null },
    { id: 2, data: diasAtras(8), categoria: "Peças", descricao: "Troca de mangueira (exemplo)", valor: 220, conta: "pan", responsavel: "", criadoPor: "demo", excluidoEm: null, importacaoId: null },
  ];
  const leituras = [
    { id: 1, data: diasAtras(10), valor: 1207.0, obs: "", criadoPor: "demo", criadoEm: new Date().toISOString(), excluidoEm: null },
  ];
  return { servicos, despesas, depositos: [], leituras, valorHora: 250, historico: [], importacoes: [], seq: { s: 7, d: 2, p: 0, h: 0, i: 0, l: 1 } };
}

function ler() {
  try {
    const t = localStorage.getItem(CHAVE);
    return t ? JSON.parse(t) : null;
  } catch {
    return null;
  }
}

export function criarRepoDemo() {
  let st = ler() || dadosIniciais();
  // demonstração salva antes das leituras do horímetro
  st.leituras ||= [];
  st.seq.l ??= st.leituras.length;
  st.cadastro ||= [];
  st.seq.c ??= st.cadastro.length;
  const ouvintes = new Set();
  const salvar = () => {
    try { localStorage.setItem(CHAVE, JSON.stringify(st)); } catch { /* sem armazenamento: segue em memória */ }
    ouvintes.forEach((f) => f());
  };
  const registrar = (tabela, acao, id, antes, depois) => {
    st.historico.unshift({
      id: ++st.seq.h, quando: new Date().toISOString(), usuarioId: "demo", usuarioNome: USUARIO.nome,
      tabela, acao, registroId: String(id), antes, depois,
    });
  };
  const snap = { servicos: servicoParaDb, despesas: despesaParaDb, depositos: depositoParaDb, leituras: leituraParaDb };
  const paraHist = (tabela, x) => (x ? { id: x.id, ...snap[tabela](x), excluido_em: x.excluidoEm } : null);

  function criar(tabela, seq, dados, acao = "criou") {
    const item = { ...dados, id: ++st.seq[seq], criadoPor: "demo", criadoEm: new Date().toISOString(), excluidoEm: null };
    st[tabela] = [...st[tabela], item];
    registrar(tabela, acao, item.id, null, paraHist(tabela, item));
    return item;
  }
  function alterar(tabela, id, mudar, acao = "editou") {
    const antes = st[tabela].find((x) => x.id === id);
    if (!antes) throw new Error("Item não encontrado.");
    if (antes.excluidoEm && acao !== "restaurou") throw new Error("Item excluído não pode ser alterado. Restaure primeiro.");
    const depois = { ...antes, ...mudar(antes) };
    st[tabela] = st[tabela].map((x) => (x.id === id ? depois : x));
    registrar(tabela, acao, id, paraHist(tabela, antes), paraHist(tabela, depois));
    return depois;
  }
  const feito = (r) => { salvar(); return Promise.resolve(r); };
  const agora = () => new Date().toISOString();

  return {
    tipo: "demo",
    usuario: USUARIO,
    async carregar() {
      const { seq, ...resto } = st;
      return { cadastro: [], horimetroBase: null, ...structuredClone(resto), perfis: [USUARIO] };
    },
    assinar(f) { ouvintes.add(f); return () => ouvintes.delete(f); },

    criarServico: (s) => feito(criar("servicos", "s", s)),
    atualizarServico: (id, s) => feito(alterar("servicos", id, () => s)),
    excluirServico: (id) => feito(alterar("servicos", id, () => ({ excluidoEm: agora() }), "excluiu")),
    restaurarServico: (id) => feito(alterar("servicos", id, () => ({ excluidoEm: null }), "restaurou")),

    criarDespesa: (d) => feito(criar("despesas", "d", d)),
    atualizarDespesa: (id, d) => feito(alterar("despesas", id, () => d)),
    excluirDespesa: (id) => feito(alterar("despesas", id, () => ({ excluidoEm: agora() }), "excluiu")),
    restaurarDespesa: (id) => feito(alterar("despesas", id, () => ({ excluidoEm: null }), "restaurou")),

    criarDeposito: (d) => feito(criar("depositos", "p", d)),
    criarLeitura: (l) => feito(criar("leituras", "l", l)),
    excluirLeitura: (id) => feito(alterar("leituras", id, () => ({ excluidoEm: agora() }), "excluiu")),
    excluirDeposito: (id) => feito(alterar("depositos", id, () => ({ excluidoEm: agora() }), "excluiu")),

    marcarCobranca({ id, nome }, semCobranca) {
      const antes = st.cadastro.find((k) => (id ? k.id === id : k.nome.trim().toLowerCase() === nome.trim().toLowerCase()));
      const depois = antes ? { ...antes, sem_cobranca: semCobranca } : { id: ++st.seq.c, nome: nome.trim(), sem_cobranca: semCobranca };
      st.cadastro = antes ? st.cadastro.map((k) => (k === antes ? depois : k)) : [...st.cadastro, depois];
      registrar("clientes", antes ? "editou" : "criou", depois.id, antes || null, depois);
      return feito(depois);
    },

    salvarValorHora(v) {
      const antes = st.valorHora;
      st.valorHora = v;
      registrar("config", "editou", 1, { valor_hora: antes }, { valor_hora: v });
      return feito(v);
    },

    async importar(tipo, arquivo, itens) {
      const lote = { id: ++st.seq.i, arquivo, tipo, quantidade: itens.length, criadoPor: "demo", criadoEm: agora(), desfeitoEm: null };
      st.importacoes = [lote, ...st.importacoes];
      registrar("importacoes", "criou", lote.id, null, { id: lote.id, arquivo, tipo, quantidade: itens.length });
      const tabela = tipo === "servicos" ? "servicos" : "despesas";
      const seq = tipo === "servicos" ? "s" : "d";
      itens.forEach((x) => criar(tabela, seq, { ...x, importacaoId: lote.id }));
      return feito(lote);
    },
    desfazerImportacao(id) {
      const lote = st.importacoes.find((l) => l.id === id);
      if (!lote || lote.desfeitoEm) throw new Error("Esta importação já foi desfeita.");
      st.importacoes = st.importacoes.map((l) => (l.id === id ? { ...l, desfeitoEm: agora() } : l));
      registrar("importacoes", "editou", id, { id, arquivo: lote.arquivo, desfeito_em: null }, { id, arquivo: lote.arquivo, desfeito_em: agora() });
      for (const tabela of ["servicos", "despesas"]) {
        st[tabela] = st[tabela].map((x) => (x.importacaoId === id && !x.excluidoEm ? { ...x, excluidoEm: agora() } : x));
      }
      return feito();
    },

    resetar() { st = dadosIniciais(); salvar(); },
  };
}
