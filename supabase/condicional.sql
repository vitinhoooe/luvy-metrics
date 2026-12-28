-- =====================================================================
-- LuvyMetrics v2 — CONDICIONAL (a cliente leva para provar) e TROCA
-- Rode DEPOIS de fiado.sql e entrada.sql. Pode rodar de novo sem quebrar.
-- Só acrescenta: nenhuma venda, produto ou caixa existente é alterado.
-- =====================================================================

create table if not exists public.condicionais (
  id          uuid primary key default gen_random_uuid(),
  numero      bigint generated always as identity,
  loja_id     uuid not null references public.lojas(id) on delete cascade,
  cliente     text not null check (char_length(cliente) between 1 and 80),
  whatsapp    text check (whatsapp ~ '^[0-9]{10,11}$'),
  volta_em    date not null,
  status      text not null default 'aberta' check (status in ('aberta','fechada')),
  venda_id    uuid references public.vendas(id) on delete set null,
  criado_em   timestamptz not null default now(),
  fechado_em  timestamptz
);
create index if not exists condicionais_loja_idx on public.condicionais (loja_id, status, volta_em);

create table if not exists public.condicional_itens (
  id              bigint generated always as identity primary key,
  condicional_id  uuid not null references public.condicionais(id) on delete cascade,
  loja_id         uuid not null references public.lojas(id) on delete cascade,
  produto_id      uuid references public.produtos(id) on delete set null,
  nome            text not null,
  quantidade      int not null check (quantidade > 0),
  preco_unit      numeric(12,2) not null check (preco_unit >= 0),
  vendeu          int not null default 0,
  constraint condicional_vendeu_chk check (vendeu between 0 and quantidade)
);
create index if not exists condicional_itens_idx on public.condicional_itens (condicional_id);

-- troca: uma venda nova, ligada à antiga, com o crédito do que voltou. O total pode ser negativo (a loja devolveu dinheiro).
alter table public.vendas add column if not exists troca_de uuid references public.vendas(id) on delete set null;
alter table public.vendas add column if not exists credito_troca numeric(12,2) not null default 0;
create table if not exists public.troca_itens (
  id          bigint generated always as identity primary key,
  loja_id     uuid not null references public.lojas(id) on delete cascade,
  venda_id    uuid not null references public.vendas(id) on delete cascade,      -- a venda da troca
  origem_id   uuid not null references public.vendas(id) on delete cascade,      -- a venda antiga
  item_id     bigint not null references public.venda_itens(id) on delete cascade,
  produto_id  uuid references public.produtos(id) on delete set null,
  nome        text not null,
  quantidade  int not null check (quantidade > 0),
  valor       numeric(12,2) not null
);
create index if not exists troca_itens_origem_idx on public.troca_itens (origem_id);
create index if not exists troca_itens_venda_idx on public.troca_itens (venda_id);

do $do$
declare t text;
begin
  foreach t in array array['condicionais','condicional_itens','troca_itens'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('revoke all on public.%I from anon', t);
    execute format('grant select, insert, update on public.%I to authenticated', t);
    execute format('drop policy if exists %I on public.%I', t || '_ler', t);
    execute format('drop policy if exists %I on public.%I', t || '_criar', t);
    execute format('drop policy if exists %I on public.%I', t || '_editar', t);
    execute format('create policy %I on public.%I for select using (loja_id = public.minha_loja())', t || '_ler', t);
  end loop;
end $do$;
create policy condicionais_criar on public.condicionais for insert with check (public.pode_editar(loja_id));
create policy condicionais_editar on public.condicionais for update using (public.pode_editar(loja_id)) with check (public.pode_editar(loja_id));
create policy condicional_itens_criar on public.condicional_itens for insert with check (
  public.pode_editar(loja_id) and exists (select 1 from public.condicionais c where c.id = condicional_id and c.loja_id = condicional_itens.loja_id));
create policy condicional_itens_editar on public.condicional_itens for update using (public.pode_editar(loja_id)) with check (
  public.pode_editar(loja_id) and exists (select 1 from public.condicionais c where c.id = condicional_id and c.loja_id = condicional_itens.loja_id));
-- troca não se edita: cancela a venda da troca
create policy troca_itens_criar on public.troca_itens for insert with check (
  public.pode_editar(loja_id)
  and exists (select 1 from public.vendas v where v.id = venda_id and v.loja_id = troca_itens.loja_id)
  and exists (select 1 from public.vendas v where v.id = origem_id and v.loja_id = troca_itens.loja_id));

-- saiu em condicional: tira do estoque na hora, sem virar venda
create or replace function public.criar_condicional(p_itens jsonb, p_cliente text, p_whatsapp text, p_volta date) returns bigint
language plpgsql security invoker set search_path = public as $$
declare
  v_loja uuid := public.minha_loja();
  v_id uuid; v_num bigint;
  it jsonb; p record; q int;
begin
  if v_loja is null or not public.pode_editar(v_loja) then raise exception 'SEM_ACESSO'; end if;
  if nullif(trim(p_cliente), '') is null then raise exception 'FIADO_SEM_CLIENTE'; end if;
  if jsonb_array_length(coalesce(p_itens, '[]')) = 0 then raise exception 'VENDA_VAZIA'; end if;
  insert into public.condicionais (loja_id, cliente, whatsapp, volta_em)
  values (v_loja, left(trim(p_cliente), 80), nullif(p_whatsapp, ''), p_volta) returning id, numero into v_id, v_num;

  for it in select * from jsonb_array_elements(p_itens) loop
    q := (it->>'quantidade')::int;
    if q is null or q <= 0 then raise exception 'QUANTIDADE_INVALIDA'; end if;
    select * into p from public.produtos where id = (it->>'produto_id')::uuid and loja_id = v_loja and ativo for update;
    if not found then raise exception 'PRODUTO_NAO_ENCONTRADO'; end if;
    if p.quantidade < q then raise exception 'ESTOQUE_INSUFICIENTE:%', p.nome; end if;
    update public.produtos set quantidade = quantidade - q, atualizado_em = now() where id = p.id;
    insert into public.condicional_itens (condicional_id, loja_id, produto_id, nome, quantidade, preco_unit)
    values (v_id, v_loja, p.id, p.nome, q, coalesce((it->>'preco_unit')::numeric, p.preco));
    insert into public.movimentos (loja_id, produto_id, tipo, quantidade, motivo)
    values (v_loja, p.id, 'saida', -q, 'Condicional #' || v_num);
  end loop;
  return v_num;
end $$;

-- a cliente voltou: o que ela não quis volta ao estoque e o que ela quis vira venda (à vista ou fiado)
-- p_vendidos = [{"item": 12, "quantidade": 1}]; p_parcelas só quando p_forma = 'fiado'
create or replace function public.fechar_condicional(
  p_id uuid, p_vendidos jsonb, p_forma text, p_desconto numeric, p_canal text, p_parcelas jsonb default null
) returns uuid
language plpgsql security invoker set search_path = public as $$
declare
  v_loja uuid := public.minha_loja();
  c public.condicionais;
  i record; q int; v_venda uuid; v_itens jsonb := '[]';
begin
  if v_loja is null or not public.pode_editar(v_loja) then raise exception 'SEM_ACESSO'; end if;
  select * into c from public.condicionais where id = p_id and loja_id = v_loja and status = 'aberta' for update;
  if not found then raise exception 'CONDICIONAL_NAO_ENCONTRADA'; end if;

  for i in select * from public.condicional_itens where condicional_id = c.id order by id loop
    select coalesce(sum((x->>'quantidade')::int), 0) into q from jsonb_array_elements(coalesce(p_vendidos, '[]')) x where (x->>'item')::bigint = i.id;
    if q < 0 or q > i.quantidade then raise exception 'QUANTIDADE_INVALIDA'; end if;
    if q > 0 and i.produto_id is null then raise exception 'PRODUTO_NAO_ENCONTRADO'; end if;
    update public.condicional_itens set vendeu = q where id = i.id;
    if i.produto_id is not null then
      -- volta tudo e a venda logo abaixo tira o que ficou: assim venda, custo e histórico seguem o caminho de sempre
      update public.produtos set quantidade = quantidade + i.quantidade, atualizado_em = now() where id = i.produto_id;
      insert into public.movimentos (loja_id, produto_id, tipo, quantidade, motivo)
      values (v_loja, i.produto_id, 'entrada', i.quantidade, 'Fechou a condicional #' || c.numero);
    end if;
    if q > 0 then v_itens := v_itens || jsonb_build_object('produto_id', i.produto_id, 'quantidade', q, 'preco_unit', i.preco_unit); end if;
  end loop;

  if jsonb_array_length(v_itens) > 0 then
    if p_forma = 'fiado' then
      v_venda := public.registrar_venda_fiado(v_itens, p_desconto, p_canal, c.cliente, c.whatsapp, 0, null, p_parcelas);
    else
      v_venda := public.registrar_venda(v_itens, p_forma, p_desconto, p_canal);
      update public.vendas set cliente_nome = c.cliente, cliente_whatsapp = c.whatsapp where id = v_venda;
    end if;
  end if;
  update public.condicionais set status = 'fechada', fechado_em = now(), venda_id = v_venda where id = c.id;
  return v_venda;
end $$;

-- p_devolve = [{"item": 12, "quantidade": 1}]; p_leva = itens como em registrar_venda (pode ser vazio: só devolução)
create or replace function public.registrar_troca(p_venda uuid, p_devolve jsonb, p_leva jsonb, p_forma text) returns uuid
language plpgsql security invoker set search_path = public as $$
declare
  v_loja uuid := public.minha_loja();
  o public.vendas;
  i record; x jsonb; q int; ja int;
  v_paga numeric; v_valor numeric; v_credito numeric := 0; v_custo numeric := 0; v_troca uuid; v_novo numeric := 0;
  v_dev jsonb := '[]';
begin
  if v_loja is null or not public.pode_editar(v_loja) then raise exception 'SEM_ACESSO'; end if;
  select * into o from public.vendas where id = p_venda and loja_id = v_loja and status = 'concluida' and canal <> 'historico' for update;
  if not found then raise exception 'VENDA_NAO_ENCONTRADA'; end if;
  if jsonb_array_length(coalesce(p_devolve, '[]')) = 0 then raise exception 'TROCA_VAZIA'; end if;
  -- desconto da venda antiga vale também para o que voltou
  v_paga := case when o.subtotal > 0 then (o.subtotal - o.desconto) / o.subtotal else 0 end;

  for x in select jsonb_build_object('item', (y->>'item')::bigint, 'q', sum((y->>'quantidade')::int)) from jsonb_array_elements(p_devolve) y group by (y->>'item')::bigint loop
    q := (x->>'q')::int;
    select * into i from public.venda_itens where id = (x->>'item')::bigint and venda_id = o.id;
    if not found then raise exception 'TROCA_INVALIDA'; end if;
    select coalesce(sum(t.quantidade), 0) into ja from public.troca_itens t join public.vendas v on v.id = t.venda_id where t.item_id = i.id and v.status = 'concluida';
    if q is null or q <= 0 or q > i.quantidade - ja then raise exception 'TROCA_INVALIDA'; end if;
    v_valor := round(q * i.preco_unit * v_paga, 2);
    v_credito := v_credito + v_valor;
    v_custo := v_custo + q * i.custo_unit;
    v_dev := v_dev || jsonb_build_object('item', i.id, 'produto', i.produto_id, 'nome', i.nome, 'q', q, 'valor', v_valor);
    if i.produto_id is not null then
      update public.produtos set quantidade = quantidade + q, atualizado_em = now() where id = i.produto_id and loja_id = v_loja;
      insert into public.movimentos (loja_id, produto_id, tipo, quantidade, venda_id, motivo)
      values (v_loja, i.produto_id, 'entrada', q, o.id, 'Devolvido na troca da venda #' || o.numero);
    end if;
  end loop;

  if jsonb_array_length(coalesce(p_leva, '[]')) > 0 then
    v_troca := public.registrar_venda(p_leva, p_forma, 0, o.canal);
    select subtotal into v_novo from public.vendas where id = v_troca;
  else
    insert into public.vendas (loja_id, caixa_id, canal, forma_pagamento, subtotal, desconto, total)
    values (v_loja, (select id from public.caixas where loja_id = v_loja and status = 'aberto'), o.canal, p_forma, 0, 0, 0) returning id into v_troca;
  end if;
  -- fiado ainda não foi pago: não há dinheiro para devolver
  if o.forma_pagamento = 'fiado' and v_novo < v_credito then raise exception 'TROCA_FIADO'; end if;

  update public.vendas set troca_de = o.id, credito_troca = v_credito, total = subtotal - v_credito, custo_total = custo_total - v_custo,
         cliente_nome = o.cliente_nome, cliente_whatsapp = o.cliente_whatsapp
   where id = v_troca;
  insert into public.troca_itens (loja_id, venda_id, origem_id, item_id, produto_id, nome, quantidade, valor)
  select v_loja, v_troca, o.id, (d->>'item')::bigint, (d->>'produto')::uuid, d->>'nome', (d->>'q')::int, (d->>'valor')::numeric from jsonb_array_elements(v_dev) d;
  return v_troca;
end $$;

-- cancelar venda: agora também desfaz a troca (o que tinha voltado sai de novo) e não deixa cancelar venda que já teve troca
create or replace function public.cancelar_venda(p_venda uuid) returns void
language plpgsql security invoker set search_path = public as $$
declare
  v_loja uuid := public.minha_loja();
  i record;
begin
  if v_loja is null or not public.pode_editar(v_loja) then raise exception 'SEM_ACESSO'; end if;
  update public.vendas set status = 'cancelada'
   where id = p_venda and loja_id = v_loja and status = 'concluida' and canal <> 'historico';
  if not found then raise exception 'VENDA_NAO_ENCONTRADA'; end if;
  if exists (select 1 from public.troca_itens t join public.vendas v on v.id = t.venda_id where t.origem_id = p_venda and v.status = 'concluida') then
    raise exception 'VENDA_COM_TROCA';
  end if;

  for i in select * from public.venda_itens where venda_id = p_venda and produto_id is not null loop
    update public.produtos set quantidade = quantidade + i.quantidade, atualizado_em = now() where id = i.produto_id;
    insert into public.movimentos (loja_id, produto_id, tipo, quantidade, venda_id, motivo)
    values (v_loja, i.produto_id, 'cancelamento', i.quantidade, p_venda, 'Venda cancelada');
  end loop;
  for i in select * from public.troca_itens where venda_id = p_venda and produto_id is not null loop
    update public.produtos set quantidade = quantidade - i.quantidade, atualizado_em = now() where id = i.produto_id and quantidade >= i.quantidade;
    if not found then raise exception 'ESTOQUE_INSUFICIENTE:%', i.nome; end if;
    insert into public.movimentos (loja_id, produto_id, tipo, quantidade, venda_id, motivo)
    values (v_loja, i.produto_id, 'cancelamento', -i.quantidade, p_venda, 'Troca cancelada');
  end loop;
end $$;

revoke execute on function public.criar_condicional(jsonb, text, text, date), public.fechar_condicional(uuid, jsonb, text, numeric, text, jsonb),
  public.registrar_troca(uuid, jsonb, jsonb, text) from public, anon;
grant execute on function public.criar_condicional(jsonb, text, text, date), public.fechar_condicional(uuid, jsonb, text, numeric, text, jsonb),
  public.registrar_troca(uuid, jsonb, jsonb, text) to authenticated;

notify pgrst, 'reload schema';
