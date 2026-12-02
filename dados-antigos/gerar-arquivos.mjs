/* Gera, a partir dos dados originais da planilha (servicos-planilha.js):
   - servicos-jul-ago-2026.csv : para importar pela tela "Importar" do painel
   - importar-no-banco.sql     : alternativa, para rodar direto no SQL Editor
   Rode com:  node dados-antigos/gerar-arquivos.mjs

   Regras de conversão:
   - Pix e Cartão entram no Banco Pan; Dinheiro entra em Dinheiro em espécie.
   - "Misto" é dividido lendo a observação (ex.: "R$100 em dinheiro + R$75 no Pix").
   - Sem forma de pagamento = a receber (sem datas).
   - A data da planilha vira data de início, data de fim e data do pagamento.
   - As despesas de exemplo NÃO são importadas (não são reais). */
import { writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { SEED_SERVICOS } from "./servicos-planilha.js";

const sql = (v) => (v === null || v === undefined || v === "" ? "null" : typeof v === "number" ? String(v) : `'${String(v).replace(/'/g, "''")}'`);

function dividirMisto(s) {
  const m = s.obs.match(/R\$\s*([\d.,]+)\s*em dinheiro.*R\$\s*([\d.,]+)/i);
  if (!m) throw new Error(`Não consegui dividir o pagamento misto de ${s.cliente}: "${s.obs}"`);
  const num = (t) => Number(t.replace(/\./g, "").replace(",", "."));
  const dinheiro = num(m[1]);
  const pan = num(m[2]);
  if (Math.abs(dinheiro + pan - s.valor) > 0.001) throw new Error(`Divisão de ${s.cliente} não fecha com o valor ${s.valor}`);
  return { dinheiro, pan };
}

const linhas = SEED_SERVICOS.map((s) => {
  const pago = Boolean(s.forma);
  let dinheiro = null, pan = null, meio = null;
  if (pago) {
    if (s.forma === "Dinheiro") { dinheiro = s.valor; meio = "dinheiro"; }
    else if (s.forma === "Pix") { pan = s.valor; meio = "pix"; }
    else if (s.forma === "Cartão") { pan = s.valor; meio = "cartao"; }
    else if (s.forma === "Misto") { ({ dinheiro, pan } = dividirMisto(s)); meio = "misto"; }
    else throw new Error(`Forma de pagamento desconhecida: ${s.forma}`);
  }
  const data = pago ? s.data : null;
  return `  (${[
    sql(s.cliente), sql(data), sql(data), "null", "null", sql(s.horas), "250", sql(s.valor),
    sql(pago ? "pago" : "a_receber"), sql(dinheiro), sql(pan), sql(meio), sql(data),
    sql(s.recebidoPor), sql(s.indicadoPor), sql(s.obs),
  ].join(", ")})`;
});

const total = SEED_SERVICOS.reduce((a, s) => a + s.valor, 0);
const recebido = SEED_SERVICOS.filter((s) => s.forma).reduce((a, s) => a + s.valor, 0);

const saida = `-- =====================================================================
-- Importação dos ${SEED_SERVICOS.length} serviços da planilha (gerado por scripts/gerar-importacao.mjs)
-- Rodar UMA vez, depois do schema.sql. Se já houver serviços, nada é feito.
-- =====================================================================
begin;

do $$
begin
  if exists (select 1 from public.servicos) then
    raise exception 'Já existem serviços no banco. Importação cancelada para não duplicar.';
  end if;
end $$;

insert into public.servicos
  (cliente, data_inicio, data_fim, horimetro_inicial, horimetro_final, horas, valor_hora, valor,
   status, valor_dinheiro, valor_pan, meio, pago_em, recebido_por, indicado_por, obs)
values
${linhas.join(",\n")};

-- Conferência: tem que bater com o painel antigo.
do $$
declare v_qtd int; v_total numeric; v_recebido numeric;
begin
  select count(*), sum(valor), sum(valor) filter (where status = 'pago')
    into v_qtd, v_total, v_recebido from public.servicos;
  if v_qtd <> ${SEED_SERVICOS.length} or v_total <> ${total} or v_recebido <> ${recebido} then
    raise exception 'Conferência falhou: % serviços, total %, recebido %', v_qtd, v_total, v_recebido;
  end if;
end $$;

commit;

select count(*) as servicos,
       sum(valor) filter (where status = 'pago')      as recebido,      -- esperado ${recebido}
       sum(valor) filter (where status = 'a_receber') as a_receber,     -- esperado ${total - recebido}
       sum(valor_dinheiro) as em_dinheiro,
       sum(valor_pan)      as no_banco_pan
from public.servicos;
`;

const destino = fileURLToPath(new URL("./importar-no-banco.sql", import.meta.url));
writeFileSync(destino, saida, "utf8");

/* CSV no mesmo formato do modelo da tela de importação. */
const br = (n) => (n === null || n === undefined ? "" : String(n).replace(".", ","));
const dataBr = (iso) => (iso ? iso.split("-").reverse().join("/") : "");
const cel = (v) => {
  const t = v === null || v === undefined ? "" : String(v);
  return /[;"\r\n]/.test(t) ? `"${t.replace(/"/g, '""')}"` : t;
};
const cab = ["Cliente", "Data início", "Data fim", "Horímetro inicial", "Horímetro final", "Horas", "Valor da hora", "Valor", "Situação", "Dinheiro", "Banco Pan", "Meio", "Pago em", "Recebido por", "Indicado por", "Observação"];
const csv = [cab.join(";")].concat(SEED_SERVICOS.map((s) => {
  const pago = Boolean(s.forma);
  let din = null, pan = null;
  if (s.forma === "Dinheiro") din = s.valor;
  else if (s.forma === "Pix" || s.forma === "Cartão") pan = s.valor;
  else if (s.forma === "Misto") ({ dinheiro: din, pan } = dividirMisto(s));
  const d = pago ? dataBr(s.data) : "";
  return [s.cliente, d, d, "", "", br(s.horas), "250", br(s.valor), pago ? "Pago" : "A receber", br(din), br(pan), s.forma || "", d, s.recebidoPor, s.indicadoPor, s.obs].map(cel).join(";");
})).join("\r\n");
writeFileSync(fileURLToPath(new URL("./servicos-jul-ago-2026.csv", import.meta.url)), "﻿" + csv + "\r\n", "utf8");
console.log(`OK: ${SEED_SERVICOS.length} serviços, total R$ ${total}, recebido R$ ${recebido}`);
