-- Opcional: passa os serviços do Jurandir (dono) para "sem cobrança".
-- Rode DEPOIS de 2026-12-14-sem-cobranca.sql.
--
-- 1) Primeiro rode só o SELECT abaixo e confira a lista.
--    Se algum serviço dele foi pago de verdade, anote o id para deixar de fora.

select id, cliente, data_inicio, data_fim, horas, valor, status, meio, recebido_por, obs
from public.servicos
where excluido_em is null
  and lower(trim(cliente)) = 'jurandir'
  and status in ('pago', 'a_receber')
order by data_inicio;

-- 2) Depois rode o UPDATE. Para deixar algum de fora, acrescente no fim:
--      and id not in (12, 34)
--    O texto de "recebido por" (ex.: "Serviço de Jurandir, não houve pagamento.")
--    vai para a observação, se ela estiver vazia. Fica tudo registrado no Histórico.

update public.servicos
set status = 'sem_cobranca',
    valor = 0,
    valor_dinheiro = null,
    valor_pan = null,
    meio = null,
    pago_em = null,
    obs = coalesce(obs, recebido_por),
    recebido_por = null
where excluido_em is null
  and lower(trim(cliente)) = 'jurandir'
  and status in ('pago', 'a_receber');
