-- =====================================================================
-- Importação dos 18 serviços da planilha (gerado por scripts/gerar-importacao.mjs)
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
  ('Rogerio', '2026-07-22', '2026-07-22', null, null, 1.4, 250, 350, 'pago', null, 350, 'pix', '2026-07-22', null, null, null),
  ('Alan', '2026-07-13', '2026-07-13', null, null, 0.4, 250, 100, 'pago', null, 100, 'pix', '2026-07-13', null, null, null),
  ('Lider', '2026-07-14', '2026-07-14', null, null, 0.8, 250, 200, 'pago', null, 200, 'pix', '2026-07-14', null, null, null),
  ('Rafaela', '2026-07-17', '2026-07-17', null, null, 0.7, 250, 175, 'pago', 100, 75, 'misto', '2026-07-17', 'Jurandir', null, 'R$100 em dinheiro + R$75 no Pix'),
  ('Nilton', '2026-07-20', '2026-07-20', null, null, 5, 250, 1250, 'pago', null, 1250, 'cartao', '2026-07-20', null, null, null),
  ('Edmilson', '2026-07-21', '2026-07-21', null, null, 4.4, 250, 1100, 'pago', 1100, null, 'dinheiro', '2026-07-21', 'Erica', null, null),
  ('Thiago', '2026-07-22', '2026-07-22', null, null, 0.3, 250, 75, 'pago', null, 75, 'pix', '2026-07-22', null, null, null),
  ('Vizinho do Nilton', '2026-07-22', '2026-07-22', null, null, 1, 250, 250, 'pago', 250, null, 'dinheiro', '2026-07-22', 'Erica', null, null),
  ('Alailton', '2026-07-23', '2026-07-23', null, null, 0.6, 250, 150, 'pago', null, 150, 'pix', '2026-07-23', null, null, null),
  ('Marcelo', null, null, null, null, 2.3, 250, 575, 'a_receber', null, null, null, null, null, null, null),
  ('Rone', '2026-07-24', '2026-07-24', null, null, 0.5, 250, 125, 'pago', 125, null, 'dinheiro', '2026-07-24', 'Jurandir', null, null),
  ('Juscilene', '2026-07-25', '2026-07-25', null, null, 2.8, 250, 700, 'pago', null, 700, 'pix', '2026-07-25', null, 'Rogerio', null),
  ('Dinamar', '2026-08-01', '2026-08-01', null, null, 1, 250, 250, 'pago', null, 250, 'pix', '2026-08-01', null, 'Rogerio', null),
  ('Thiago', null, null, null, null, 1.3, 250, 325, 'a_receber', null, null, null, null, null, null, null),
  ('Nilton', null, null, null, null, 1.7, 250, 425, 'a_receber', null, null, null, null, null, null, null),
  ('Clodoaldo', '2026-07-31', '2026-07-31', null, null, 1.3, 250, 325, 'pago', null, 325, 'pix', '2026-07-31', null, null, null),
  ('Ricardo', null, null, null, null, 6.4, 250, 1600, 'a_receber', null, null, null, null, null, null, null),
  ('Daiana', '2026-07-31', '2026-07-31', null, null, 2, 250, 500, 'pago', 500, null, 'dinheiro', '2026-07-31', 'Erica', null, null);

-- Conferência: tem que bater com o painel antigo.
do $$
declare v_qtd int; v_total numeric; v_recebido numeric;
begin
  select count(*), sum(valor), sum(valor) filter (where status = 'pago')
    into v_qtd, v_total, v_recebido from public.servicos;
  if v_qtd <> 18 or v_total <> 8475 or v_recebido <> 5550 then
    raise exception 'Conferência falhou: % serviços, total %, recebido %', v_qtd, v_total, v_recebido;
  end if;
end $$;

commit;

select count(*) as servicos,
       sum(valor) filter (where status = 'pago')      as recebido,      -- esperado 5550
       sum(valor) filter (where status = 'a_receber') as a_receber,     -- esperado 2925
       sum(valor_dinheiro) as em_dinheiro,
       sum(valor_pan)      as no_banco_pan
from public.servicos;
