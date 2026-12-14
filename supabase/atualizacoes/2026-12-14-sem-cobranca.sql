-- Atualização de 14/12/2026: serviço "sem cobrança" (uso do dono).
-- Rode uma vez no SQL Editor do Supabase. Pode rodar de novo sem problema.
-- Não muda nenhum serviço já lançado.

alter table public.servicos drop constraint if exists servicos_status_check;
alter table public.servicos add constraint servicos_status_check
  check (status in ('andamento', 'a_receber', 'pago', 'sem_cobranca'));

alter table public.servicos drop constraint if exists sem_cobranca_valido;
alter table public.servicos add constraint sem_cobranca_valido
  check (status <> 'sem_cobranca' or valor = 0);

-- Cliente marcado para não cobrar (ex.: o dono).
alter table public.clientes add column if not exists sem_cobranca boolean not null default false;

select 'ok' as resultado;
