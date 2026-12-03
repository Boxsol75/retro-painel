/* Conversão entre o formato do banco (snake_case) e o do app (camelCase). */

const num = (v) => (v === null || v === undefined ? null : Number(v));

export const servicoDeDb = (r) => ({
  id: r.id,
  cliente: r.cliente,
  dataInicio: r.data_inicio,
  dataFim: r.data_fim,
  horimetroInicial: num(r.horimetro_inicial),
  horimetroFinal: num(r.horimetro_final),
  horas: num(r.horas),
  valorHora: num(r.valor_hora),
  valor: num(r.valor),
  status: r.status,
  valorDinheiro: num(r.valor_dinheiro),
  valorPan: num(r.valor_pan),
  meio: r.meio,
  pagoEm: r.pago_em,
  recebidoPor: r.recebido_por || "",
  indicadoPor: r.indicado_por || "",
  obs: r.obs || "",
  importacaoId: r.importacao_id ?? null,
  criadoPor: r.criado_por,
  criadoEm: r.criado_em,
  excluidoEm: r.excluido_em,
});

const vazio = (t) => (t && String(t).trim() ? String(t).trim() : null);

/* Só os campos que o app pode gravar. Quem criou, datas de criação e
   exclusão são preenchidos pelo banco. */
export const servicoParaDb = (s) => ({
  cliente: s.cliente.trim(),
  data_inicio: s.dataInicio || null,
  data_fim: s.dataFim || null,
  horimetro_inicial: s.horimetroInicial ?? null,
  horimetro_final: s.horimetroFinal ?? null,
  horas: s.horas ?? null,
  valor_hora: s.valorHora,
  valor: s.valor ?? null,
  status: s.status,
  valor_dinheiro: s.valorDinheiro ?? null,
  valor_pan: s.valorPan ?? null,
  meio: s.meio ?? null,
  pago_em: s.pagoEm || null,
  recebido_por: vazio(s.recebidoPor),
  indicado_por: vazio(s.indicadoPor),
  obs: vazio(s.obs),
  ...(s.importacaoId ? { importacao_id: s.importacaoId } : {}),
});

export const despesaDeDb = (r) => ({
  id: r.id,
  data: r.data,
  categoria: r.categoria,
  descricao: r.descricao || "",
  valor: num(r.valor),
  conta: r.conta,
  responsavel: r.responsavel || "",
  importacaoId: r.importacao_id ?? null,
  criadoPor: r.criado_por,
  criadoEm: r.criado_em,
  excluidoEm: r.excluido_em,
});

export const despesaParaDb = (d) => ({
  data: d.data,
  categoria: d.categoria.trim(),
  descricao: vazio(d.descricao),
  valor: d.valor,
  conta: d.conta || null,
  responsavel: vazio(d.responsavel),
  ...(d.importacaoId ? { importacao_id: d.importacaoId } : {}),
});

export const leituraDeDb = (r) => ({
  id: r.id,
  data: r.data,
  valor: num(r.valor),
  obs: r.obs || "",
  criadoPor: r.criado_por,
  criadoEm: r.criado_em,
  excluidoEm: r.excluido_em,
});

export const leituraParaDb = (l) => ({
  data: l.data,
  valor: l.valor,
  obs: vazio(l.obs),
});

export const depositoDeDb = (r) => ({
  id: r.id,
  data: r.data,
  valor: num(r.valor),
  responsavel: r.responsavel || "",
  obs: r.obs || "",
  criadoPor: r.criado_por,
  criadoEm: r.criado_em,
  excluidoEm: r.excluido_em,
});

export const depositoParaDb = (d) => ({
  data: d.data,
  valor: d.valor,
  responsavel: vazio(d.responsavel),
  obs: vazio(d.obs),
});

export const importacaoDeDb = (r) => ({
  id: r.id,
  arquivo: r.arquivo,
  tipo: r.tipo,
  quantidade: r.quantidade,
  criadoPor: r.criado_por,
  criadoEm: r.criado_em,
  desfeitoEm: r.desfeito_em,
});

export const historicoDeDb = (r) => ({
  id: r.id,
  quando: r.quando,
  usuarioId: r.usuario_id,
  usuarioNome: r.usuario_nome,
  tabela: r.tabela,
  acao: r.acao,
  registroId: r.registro_id,
  antes: r.antes,
  depois: r.depois,
});
