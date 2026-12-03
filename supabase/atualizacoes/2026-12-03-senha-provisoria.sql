-- Atualização: senha provisória (troca obrigatória no primeiro login)
-- e apagar usuário sem erro (Authentication → Users → Delete user).
-- Rodar UMA vez no SQL Editor, em bancos criados antes de 03/12/2026.
-- Pode rodar de novo sem problema.

alter table public.perfis add column if not exists trocar_senha boolean not null default false;

create or replace function public.senha_trocada() returns void
language sql security definer set search_path = public as $$
  update public.perfis set trocar_senha = false where id = auth.uid();
$$;
revoke execute on function public.senha_trocada() from public, anon;
grant execute on function public.senha_trocada() to authenticated;

-- Apagar usuário: libera a limpeza automática de "quem criou/excluiu".
create or replace function public.eh_desvinculo(a jsonb, d jsonb) returns boolean
language sql stable security definer set search_path = public as $$
  select (a - array['criado_por','excluido_por','desfeito_por','atualizado_em'])
       = (d - array['criado_por','excluido_por','desfeito_por','atualizado_em'])
     and not exists (
       select 1 from jsonb_each_text(a) k
       where k.key in ('criado_por','excluido_por','desfeito_por')
         and k.value is distinct from d ->> k.key
         and (d ->> k.key is not null or exists (select 1 from public.perfis where id = k.value::uuid)));
$$;

create or replace function public.carimbar() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if tg_op = 'INSERT' then
    new.criado_por   := coalesce(auth.uid(), new.criado_por);
    new.criado_em    := now();
    new.excluido_em  := null;
    new.excluido_por := null;
  else
    if public.eh_desvinculo(to_jsonb(old), to_jsonb(new)) then return new; end if;
    -- quem criou e quando nunca mudam
    new.criado_por := old.criado_por;
    new.criado_em  := old.criado_em;

    if old.excluido_em is null and new.excluido_em is not null then
      new.excluido_em  := now();
      new.excluido_por := auth.uid();
    elsif old.excluido_em is not null and new.excluido_em is null then
      if auth.uid() is not null and not public.eh_admin() then
        raise exception 'Só o administrador pode restaurar itens excluídos.';
      end if;
      new.excluido_por := null;
    elsif old.excluido_em is not null then
      raise exception 'Item excluído não pode ser alterado. Restaure primeiro.';
    else
      new.excluido_por := null;
    end if;
  end if;
  new.atualizado_em := now();
  return new;
end $$;

create or replace function public.carimbar_importacao() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if tg_op = 'INSERT' then
    new.criado_por := coalesce(auth.uid(), new.criado_por);
    new.criado_em := now();
    new.desfeito_em := null;
    new.desfeito_por := null;
  else
    if public.eh_desvinculo(to_jsonb(old), to_jsonb(new)) then return new; end if;
    if old.desfeito_em is not null then
      raise exception 'Esta importação já foi desfeita.';
    end if;
    -- só pode mudar para "desfeito"; o resto fica como estava
    new.id := old.id; new.arquivo := old.arquivo; new.tipo := old.tipo; new.quantidade := old.quantidade;
    new.criado_por := old.criado_por; new.criado_em := old.criado_em;
    if new.desfeito_em is not null then
      new.desfeito_em := now();
      new.desfeito_por := auth.uid();
    end if;
  end if;
  return new;
end $$;

create or replace function public.registrar_historico() returns trigger
language plpgsql security definer set search_path = public as $$
declare
  v_nome  text;
  v_acao  text;
  v_antes jsonb := case when tg_op in ('UPDATE', 'DELETE') then to_jsonb(old) end;
  v_dep   jsonb := case when tg_op in ('INSERT', 'UPDATE') then to_jsonb(new) end;
begin
  if tg_op = 'UPDATE' and v_antes - 'atualizado_em' = v_dep - 'atualizado_em' then
    return null; -- nada mudou de verdade
  end if;
  if tg_op = 'UPDATE' and public.eh_desvinculo(v_antes, v_dep) then
    return null; -- só a limpeza de um usuário apagado
  end if;

  select nome into v_nome from public.perfis where id = auth.uid();

  if tg_op = 'INSERT' then
    v_acao := 'criou';
  elsif tg_op = 'DELETE' then
    v_acao := 'apagou';
  elsif (v_antes ->> 'excluido_em') is null and (v_dep ->> 'excluido_em') is not null then
    v_acao := 'excluiu';
  elsif (v_antes ->> 'excluido_em') is not null and (v_dep ->> 'excluido_em') is null then
    v_acao := 'restaurou';
  else
    v_acao := 'editou';
  end if;

  insert into public.historico (usuario_id, usuario_nome, tabela, acao, registro_id, antes, depois)
  values (
    auth.uid(),
    coalesce(v_nome, case when auth.uid() is null then 'Sistema' else 'Desconhecido' end),
    tg_table_name,
    v_acao,
    coalesce(v_dep ->> 'id', v_antes ->> 'id'),
    v_antes,
    v_dep
  );
  return null;
end $$;

revoke execute on function public.eh_desvinculo(jsonb, jsonb) from public, anon, authenticated;
revoke execute on function public.carimbar(), public.carimbar_importacao(), public.registrar_historico() from public, anon, authenticated;

select 'ok' as atualizacao;
