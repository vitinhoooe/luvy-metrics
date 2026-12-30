-- =====================================================================
-- LuvyMetrics v2 — VALIDADE (lotes com data e aviso antes de vencer)
-- Rode DEPOIS de equipe.sql. Pode rodar de novo sem quebrar.
-- Cada linha diz quantas unidades do produto vencem em cada data. A soma nunca passa do estoque:
-- quando o estoque baixa (venda, saída, contagem), sai primeiro o que não tem data e depois o que vence antes.
-- O que já venceu só sai por último, para o aviso não sumir sozinho.
-- =====================================================================

create table if not exists public.validades (
  id          uuid primary key default gen_random_uuid(),
  loja_id     uuid not null references public.lojas(id) on delete cascade,
  produto_id  uuid not null references public.produtos(id) on delete cascade,
  vence_em    date not null check (vence_em between date '2020-01-01' and date '2099-12-31'),
  quantidade  int  not null check (quantidade > 0),
  criado_em   timestamptz not null default now(),
  unique (produto_id, vence_em)
);
create index if not exists validades_loja_idx on public.validades (loja_id, vence_em);

alter table public.validades enable row level security;
revoke all on public.validades from anon, authenticated;
grant select, delete on public.validades to authenticated;
drop policy if exists validades_ler on public.validades;
drop policy if exists validades_apagar on public.validades;
create policy validades_ler    on public.validades for select using (loja_id = public.minha_loja());
create policy validades_apagar on public.validades for delete using (public.pode_editar(loja_id));

-- estoque baixou: ajusta os lotes para a soma nunca passar do que existe
create or replace function public.validades_ajustar() returns trigger
language plpgsql security definer set search_path = public as $$
declare v_sobra int; r record; v_hoje date := (now() at time zone 'America/Sao_Paulo')::date;
begin
  select coalesce(sum(quantidade), 0) - greatest(new.quantidade, 0) into v_sobra from public.validades where produto_id = new.id;
  if v_sobra <= 0 then return null; end if;
  for r in select id, quantidade from public.validades where produto_id = new.id order by (vence_em < v_hoje), vence_em for update loop
    exit when v_sobra <= 0;
    if r.quantidade <= v_sobra then delete from public.validades where id = r.id;
    else update public.validades set quantidade = r.quantidade - v_sobra where id = r.id; end if;
    v_sobra := v_sobra - r.quantidade;
  end loop;
  return null;
end $$;
revoke execute on function public.validades_ajustar() from public, anon, authenticated;
drop trigger if exists produtos_validades on public.produtos;
create trigger produtos_validades after update of quantidade on public.produtos
  for each row when (new.quantidade < old.quantidade) execute function public.validades_ajustar();

-- informa a validade. p_entrada = true: a mercadoria acabou de chegar e também soma no estoque
create or replace function public.validade_registrar(p_produto uuid, p_vence date, p_qtd int, p_entrada boolean default false, p_motivo text default null) returns int
language plpgsql security definer set search_path = public as $$
declare v_loja uuid := public.minha_loja(); v_estoque int; v_datado int;
begin
  if v_loja is null or not public.pode_editar(v_loja) then raise exception 'SEM_ACESSO'; end if;
  if p_vence is null or p_vence not between date '2020-01-01' and date '2099-12-31' then raise exception 'DATA_INVALIDA'; end if;
  if p_qtd is null or p_qtd < 1 or p_qtd > 1000000 then raise exception 'QUANTIDADE_INVALIDA'; end if;
  select quantidade into v_estoque from public.produtos where id = p_produto and loja_id = v_loja and ativo for update;
  if not found then raise exception 'PRODUTO_NAO_ENCONTRADO'; end if;
  if coalesce(p_entrada, false) then
    v_estoque := public.movimentar_estoque(p_produto, p_qtd, 'entrada', left(p_motivo, 120));
  end if;
  select coalesce(sum(quantidade), 0) into v_datado from public.validades where produto_id = p_produto;
  if v_datado + p_qtd > v_estoque then raise exception 'VALIDADE_ACIMA_DO_ESTOQUE'; end if;
  insert into public.validades (loja_id, produto_id, vence_em, quantidade) values (v_loja, p_produto, p_vence, p_qtd)
  on conflict (produto_id, vence_em) do update set quantidade = public.validades.quantidade + excluded.quantidade;
  return v_estoque;
end $$;

-- venceu (ou estragou): tira o lote inteiro do estoque e deixa no histórico
create or replace function public.validade_baixar(p_id uuid) returns int
language plpgsql security definer set search_path = public as $$
declare v_loja uuid := public.minha_loja(); v_produto uuid; l record;
begin
  if v_loja is null or not public.pode_editar(v_loja) then raise exception 'SEM_ACESSO'; end if;
  select produto_id into v_produto from public.validades where id = p_id and loja_id = v_loja;
  if not found then raise exception 'LOTE_NAO_ENCONTRADO'; end if;
  perform 1 from public.produtos where id = v_produto for update; -- mesma ordem de trava da venda
  delete from public.validades where id = p_id returning * into l;
  if not found then raise exception 'LOTE_NAO_ENCONTRADO'; end if;
  perform public.movimentar_estoque(l.produto_id, -l.quantidade, 'saida', 'Validade ' || to_char(l.vence_em, 'DD/MM/YYYY'));
  return l.quantidade;
end $$;

revoke execute on function public.validade_registrar(uuid, date, int, boolean, text) from public, anon;
revoke execute on function public.validade_baixar(uuid) from public, anon;
grant execute on function public.validade_registrar(uuid, date, int, boolean, text) to authenticated;
grant execute on function public.validade_baixar(uuid) to authenticated;

notify pgrst, 'reload schema';
