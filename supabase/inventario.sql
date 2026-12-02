-- Inventário do projeto Supabase (só leitura, não altera nada).
-- Rode no SQL Editor e copie o resultado (uma linha com um JSON).
select jsonb_pretty(jsonb_build_object(
  'tabelas', (
    select jsonb_agg(jsonb_build_object(
      'tabela', c.relname,
      'rls', c.relrowsecurity,
      'linhas', (xpath('/row/n/text()', query_to_xml(format('select count(*) n from public.%I', c.relname), false, true, '')))[1]::text::int,
      'colunas', (select jsonb_agg(a.attname || ' ' || format_type(a.atttypid, a.atttypmod) || case when a.attnotnull then ' not null' else '' end order by a.attnum)
                  from pg_attribute a where a.attrelid = c.oid and a.attnum > 0 and not a.attisdropped),
      'chaves_estrangeiras', (select jsonb_agg(pg_get_constraintdef(k.oid)) from pg_constraint k where k.conrelid = c.oid and k.contype = 'f'),
      'gatilhos', (select jsonb_agg(t.tgname) from pg_trigger t where t.tgrelid = c.oid and not t.tgisinternal),
      'permissoes_anon', (select jsonb_agg(privilege_type) from information_schema.role_table_grants g where g.table_schema = 'public' and g.table_name = c.relname and g.grantee = 'anon')
    ) order by c.relname)
    from pg_class c join pg_namespace n on n.oid = c.relnamespace
    where n.nspname = 'public' and c.relkind in ('r', 'p')
  ),
  'politicas', (select jsonb_agg(jsonb_build_object('tabela', tablename, 'nome', policyname, 'comando', cmd, 'papeis', roles, 'using', qual, 'check', with_check)) from pg_policies where schemaname = 'public'),
  'views', (select jsonb_agg(table_name) from information_schema.views where table_schema = 'public'),
  'funcoes', (select jsonb_agg(p.proname || '(' || pg_get_function_identity_arguments(p.oid) || ')' || case when p.prosecdef then ' SECURITY DEFINER' else '' end)
              from pg_proc p join pg_namespace n on n.oid = p.pronamespace where n.nspname = 'public'),
  'tipos', (select jsonb_agg(t.typname) from pg_type t join pg_namespace n on n.oid = t.typnamespace where n.nspname = 'public' and t.typtype = 'e'),
  'realtime', (select jsonb_agg(tablename) from pg_publication_tables where pubname = 'supabase_realtime'),
  'usuarios_auth', (select jsonb_build_object('total', count(*), 'confirmados', count(email_confirmed_at), 'dominios', jsonb_agg(distinct split_part(email, '@', 2))) from auth.users),
  'buckets_storage', (select jsonb_agg(jsonb_build_object('nome', name, 'publico', public)) from storage.buckets),
  'extensoes', (select jsonb_agg(extname) from pg_extension)
)) as inventario;
