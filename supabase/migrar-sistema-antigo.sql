-- =====================================================================
-- Migração do sistema antigo para o Retro Painel
-- Rodar UMA vez, DEPOIS do schema.sql (SQL Editor > New query > Run).
--
-- O schema.sql já guardou as tabelas antigas, intactas, no esquema "antigo".
-- Este script só copia os dados úteis para o painel:
--   1. Clientes (nome e contato).
--   2. Abastecimentos (Diesel) e manutenções já feitas (Manutenção) como
--      despesas, em dois lotes de importação que o administrador pode desfazer.
--   3. O maior horímetro já registrado vira o ponto de partida.
--   4. O bucket "comprovantes" deixa de ser público.
-- Tudo roda numa transação: se algo falhar, nada muda.
-- =====================================================================

do $$
begin
  if to_regclass('public.perfis') is null or to_regclass('public.clientes') is null then
    raise exception 'Rode o schema.sql (versão nova) antes desta migração.';
  end if;
  if not exists (select 1 from pg_namespace where nspname = 'antigo') then
    raise exception 'Não há sistema antigo guardado (esquema "antigo" não existe).';
  end if;
  if exists (select 1 from public.importacoes where arquivo like 'Sistema antigo%') or exists (select 1 from public.clientes) then
    raise exception 'A migração já foi feita (ou já há clientes no painel). Nada foi alterado.';
  end if;
end $$;

-- ---------------------------------------------------------------------
-- 1. Clientes
-- ---------------------------------------------------------------------
do $$
begin
  if to_regclass('antigo.clientes') is not null then
    insert into public.clientes (nome, telefone, documento, email, endereco, cidade, obs, criado_em)
    select left(trim(nome), 120),
           left(nullif(trim(telefone), ''), 40),
           left(nullif(trim(coalesce(nullif(trim(cpf_cnpj), ''), documento)), ''), 30),
           left(nullif(trim(email), ''), 120),
           left(nullif(trim(endereco), ''), 200),
           left(nullif(trim(cidade), ''), 80),
           left(nullif(trim(observacoes), ''), 500),
           created_at
    from antigo.clientes
    where length(trim(coalesce(nome, ''))) > 0
    order by created_at;
  end if;
end $$;

-- ---------------------------------------------------------------------
-- 2. Abastecimentos e manutenções viram despesas
-- ---------------------------------------------------------------------
do $$
declare
  v_lote bigint;
  v_qtd  int;
begin
  if to_regclass('antigo.abastecimentos') is not null then
    select count(*) into v_qtd from antigo.abastecimentos where valor_total > 0;
    if v_qtd > 0 then
      insert into public.importacoes (arquivo, tipo, quantidade)
      values ('Sistema antigo · abastecimentos', 'despesas', v_qtd) returning id into v_lote;

      insert into public.despesas (data, categoria, descricao, valor, conta, responsavel, importacao_id)
      select data,
             case when tipo_combustivel ilike '%diesel%' or tipo_combustivel is null then 'Diesel' else 'Combustível' end,
             left(concat_ws(' · ',
               replace(litros::text, '.', ',') || ' L a R$ ' || replace(preco_litro::text, '.', ','),
               nullif(trim(posto_fornecedor), ''),
               'horímetro ' || replace(horimetro::text, '.', ','),
               case when nullif(trim(nota_fiscal), '') is not null then 'NF ' || trim(nota_fiscal) end,
               nullif(trim(observacoes), '')), 200),
             valor_total,
             null,
             left(nullif(trim(operador), ''), 60),
             v_lote
      from antigo.abastecimentos
      where valor_total > 0
      order by data, created_at;
    end if;
  end if;

  if to_regclass('antigo.manutencoes') is not null then
    select count(*) into v_qtd from antigo.manutencoes where valor_total > 0 and data_manutencao <= current_date and status !~* '(agend|pend|planej|previst|cancel)';
    if v_qtd > 0 then
      insert into public.importacoes (arquivo, tipo, quantidade)
      values ('Sistema antigo · manutenções', 'despesas', v_qtd) returning id into v_lote;

      insert into public.despesas (data, categoria, descricao, valor, conta, responsavel, importacao_id)
      select data_manutencao,
             'Manutenção',
             left(concat_ws(' · ',
               nullif(trim(titulo), ''),
               nullif(trim(tipo), ''),
               nullif(trim(descricao_pecas), ''),
               nullif(trim(fornecedor), ''),
               'horímetro ' || replace(horimetro_momento::text, '.', ','),
               nullif(trim(observacoes), '')), 200),
             valor_total,
             null,
             left(nullif(trim(mecanico_responsavel), ''), 60),
             v_lote
      from antigo.manutencoes
      where valor_total > 0 and data_manutencao <= current_date and status !~* '(agend|pend|planej|previst|cancel)'
      order by data_manutencao, created_at;
    end if;
  end if;
end $$;

-- ---------------------------------------------------------------------
-- 3. Horímetro de partida (maior número já registrado da máquina)
-- ---------------------------------------------------------------------
do $$
declare v numeric;
begin
  select max(x) into v from (
    select horimetro_atual as x from antigo.maquinas where to_regclass('antigo.maquinas') is not null
    union all select horimetro from antigo.abastecimentos
    union all select horimetro_momento from antigo.manutencoes where data_manutencao <= current_date and status !~* '(agend|pend|planej|previst|cancel)'
  ) h;
  if v is not null then
    update public.config set horimetro_base = round(v, 1) where id = 1;
  end if;
exception when undefined_table then
  null; -- alguma tabela antiga não existia; segue sem horímetro de partida
end $$;

-- ---------------------------------------------------------------------
-- 4. Comprovantes: só com link assinado, nunca público
-- ---------------------------------------------------------------------
do $$
begin
  if to_regclass('storage.buckets') is not null then
    update storage.buckets set public = false where id = 'comprovantes' or name = 'comprovantes';
  end if;
end $$;

-- ---------------------------------------------------------------------
-- Conferência
-- ---------------------------------------------------------------------
select
  (select count(*) from public.clientes)                                   as clientes_trazidos,
  (select count(*) from public.despesas where categoria in ('Diesel', 'Combustível')) as despesas_combustivel,
  (select count(*) from public.despesas where categoria = 'Manutenção')     as despesas_manutencao,
  (select sum(valor) from public.despesas)                                 as total_despesas,
  (select horimetro_base from public.config where id = 1)                  as horimetro_partida,
  (select string_agg(table_name, ', ' order by table_name) from information_schema.tables where table_schema = 'antigo') as guardadas_em_antigo;
