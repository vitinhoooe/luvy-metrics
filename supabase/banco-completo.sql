-- =====================================================================
-- LuvyMetrics — BANCO COMPLETO, num arquivo só (projeto Supabase NOVO)
-- Supabase → SQL Editor → New query → cole TUDO → Run. Pode rodar de novo sem quebrar.
-- Gerado juntando, na ordem: schema, vitrine, fornecedores, entrada, mercadopago, vitrine2, relatorio, stripe.
-- =====================================================================


-- >>>>>>>>>> schema.sql <<<<<<<<<<

-- =====================================================================
-- LuvyMetrics v2 — banco do zero (Fase 1)
-- Como usar: Supabase → SQL Editor → New query → cole tudo → Run.
-- Pode rodar de novo sem quebrar (usa "if not exists" / "or replace").
-- =====================================================================

create extension if not exists pg_trgm;

-- ---------------------------------------------------------------------
-- LOJAS: 1 por usuária (dona)
-- ---------------------------------------------------------------------
create table if not exists public.lojas (
  id          uuid primary key default gen_random_uuid(),
  dono        uuid not null unique references auth.users(id) on delete cascade,
  nome        text not null check (length(trim(nome)) between 2 and 80),
  slug        text not null unique check (slug ~ '^[a-z0-9]([a-z0-9-]{1,38}[a-z0-9])$'),
  cidade      text not null,
  uf          char(2) not null,
  categorias  text[] not null default '{}',
  whatsapp    text,
  criado_em   timestamptz not null default now()
);

-- ---------------------------------------------------------------------
-- ASSINATURAS: só o servidor (service role / webhook) altera
-- ---------------------------------------------------------------------
create table if not exists public.assinaturas (
  loja_id           uuid primary key references public.lojas(id) on delete cascade,
  plano             text not null default 'pro' check (plano in ('starter','pro','business')),
  status            text not null default 'teste' check (status in ('teste','ativo','atrasado','cancelado')),
  teste_ate         timestamptz not null default now() + interval '7 days',
  pago_ate          timestamptz,
  asaas_cliente     text,
  asaas_assinatura  text,
  atualizado_em     timestamptz not null default now()
);

-- toda loja nova já nasce com 7 dias de teste do Pro
create or replace function public.criar_assinatura_teste() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into public.assinaturas (loja_id) values (new.id) on conflict do nothing;
  return new;
end $$;

drop trigger if exists trg_loja_assinatura on public.lojas;
create trigger trg_loja_assinatura after insert on public.lojas
  for each row execute function public.criar_assinatura_teste();

-- ---------------------------------------------------------------------
-- PRODUTOS + ESTOQUE
-- ---------------------------------------------------------------------
create table if not exists public.importacoes (
  id            uuid primary key default gen_random_uuid(),
  loja_id       uuid not null references public.lojas(id) on delete cascade,
  arquivo       text,
  criados       int not null default 0,
  atualizados   int not null default 0,
  ignorados     int not null default 0,
  mapeamento    jsonb,
  desfeita      boolean not null default false,
  criado_em     timestamptz not null default now()
);

create table if not exists public.produtos (
  id              uuid primary key default gen_random_uuid(),
  loja_id         uuid not null references public.lojas(id) on delete cascade,
  nome            text not null check (length(trim(nome)) between 1 and 160),
  categoria       text,
  codigo_barras   text,
  sku             text,
  fornecedor      text,
  custo           numeric(12,2) not null default 0 check (custo >= 0),
  preco           numeric(12,2) not null default 0 check (preco >= 0),
  quantidade      int not null default 0 check (quantidade >= 0),
  estoque_minimo  int not null default 2 check (estoque_minimo >= 0),
  foto_url        text,
  na_vitrine      boolean not null default true,
  ativo           boolean not null default true,
  importacao_id   uuid references public.importacoes(id) on delete set null,
  criado_em       timestamptz not null default now(),
  atualizado_em   timestamptz not null default now()
);
create index if not exists produtos_loja_idx on public.produtos (loja_id) where ativo;
create index if not exists produtos_nome_trgm on public.produtos using gin (nome gin_trgm_ops);
create unique index if not exists produtos_codigo_uq on public.produtos (loja_id, codigo_barras)
  where codigo_barras is not null and ativo;

create table if not exists public.movimentos (
  id             bigint generated always as identity primary key,
  loja_id        uuid not null references public.lojas(id) on delete cascade,
  produto_id     uuid not null references public.produtos(id) on delete cascade,
  tipo           text not null check (tipo in ('entrada','saida','ajuste','venda','cancelamento','importacao')),
  quantidade     int not null,               -- positivo entra, negativo sai
  motivo         text,
  venda_id       uuid,
  importacao_id  uuid references public.importacoes(id) on delete set null,
  criado_por     uuid default auth.uid(),
  criado_em      timestamptz not null default now()
);
create index if not exists movimentos_produto_idx on public.movimentos (produto_id, criado_em desc);

-- ---------------------------------------------------------------------
-- CAIXA + VENDAS (balcão agora; vitrine e IA usam as mesmas tabelas depois)
-- ---------------------------------------------------------------------
create table if not exists public.caixas (
  id             uuid primary key default gen_random_uuid(),
  loja_id        uuid not null references public.lojas(id) on delete cascade,
  status         text not null default 'aberto' check (status in ('aberto','fechado')),
  troco_inicial  numeric(12,2) not null default 0,
  valor_contado  numeric(12,2),
  observacao     text,
  aberto_em      timestamptz not null default now(),
  fechado_em     timestamptz
);
create unique index if not exists caixa_aberto_uq on public.caixas (loja_id) where status = 'aberto';

create table if not exists public.vendas (
  id               uuid primary key default gen_random_uuid(),
  numero           bigint generated always as identity,
  loja_id          uuid not null references public.lojas(id) on delete cascade,
  caixa_id         uuid references public.caixas(id) on delete set null,
  canal            text not null default 'balcao' check (canal in ('balcao','vitrine','ia','manual')),
  forma_pagamento  text not null check (forma_pagamento in ('dinheiro','pix','debito','credito','outro')),
  subtotal         numeric(12,2) not null,
  desconto         numeric(12,2) not null default 0,
  total            numeric(12,2) not null,
  custo_total      numeric(12,2) not null default 0,
  status           text not null default 'concluida' check (status in ('concluida','cancelada')),
  criado_em        timestamptz not null default now()
);
create index if not exists vendas_loja_data_idx on public.vendas (loja_id, criado_em desc);

create table if not exists public.venda_itens (
  id          bigint generated always as identity primary key,
  venda_id    uuid not null references public.vendas(id) on delete cascade,
  produto_id  uuid references public.produtos(id) on delete set null,
  nome        text not null,
  quantidade  int not null check (quantidade > 0),
  preco_unit  numeric(12,2) not null,
  custo_unit  numeric(12,2) not null default 0
);

-- uso de IA por mês (para os limites de cada plano)
create table if not exists public.uso_ia (
  loja_id     uuid not null references public.lojas(id) on delete cascade,
  mes         date not null,
  tipo        text not null,
  quantidade  int not null default 0,
  primary key (loja_id, mes, tipo)
);

-- ---------------------------------------------------------------------
-- FUNÇÕES DE ACESSO
-- ---------------------------------------------------------------------
create or replace function public.minha_loja() returns uuid
language sql stable security definer set search_path = public as $$
  select id from public.lojas where dono = auth.uid()
$$;

-- pode editar = dona da loja E (teste no prazo OU ativo OU atrasado há no máx. 3 dias)
create or replace function public.pode_editar(p_loja uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from public.lojas l join public.assinaturas a on a.loja_id = l.id
    where l.id = p_loja and l.dono = auth.uid()
      and (
        (a.status = 'teste' and a.teste_ate > now())
        or a.status = 'ativo'
        or (a.status = 'atrasado' and coalesce(a.pago_ate, now()) + interval '3 days' > now())
      )
  )
$$;

-- ---------------------------------------------------------------------
-- RLS
-- ---------------------------------------------------------------------
alter table public.lojas        enable row level security;
alter table public.assinaturas  enable row level security;
alter table public.importacoes  enable row level security;
alter table public.produtos     enable row level security;
alter table public.movimentos   enable row level security;
alter table public.caixas       enable row level security;
alter table public.vendas       enable row level security;
alter table public.venda_itens  enable row level security;
alter table public.uso_ia       enable row level security;

do $$
declare t text;
begin
  -- limpa políticas antigas para poder rodar o script de novo
  for t in select unnest(array['lojas','assinaturas','importacoes','produtos','movimentos','caixas','vendas','venda_itens','uso_ia']) loop
    execute (select coalesce(string_agg(format('drop policy if exists %I on public.%I;', policyname, t), ''), '')
             from pg_policies where schemaname = 'public' and tablename = t);
  end loop;
end $$;

-- lojas: dona lê/cria/edita a própria
create policy lojas_ler    on public.lojas for select using (dono = auth.uid());
create policy lojas_criar  on public.lojas for insert with check (dono = auth.uid());
create policy lojas_editar on public.lojas for update using (dono = auth.uid()) with check (dono = auth.uid());

-- assinaturas: só leitura (escrita só pelo servidor com service role)
create policy assinaturas_ler on public.assinaturas for select using (loja_id = public.minha_loja());

-- tabelas da operação: lê sempre; escreve só com plano em dia
create policy importacoes_ler    on public.importacoes for select using (loja_id = public.minha_loja());
create policy importacoes_editar on public.importacoes for all using (public.pode_editar(loja_id)) with check (public.pode_editar(loja_id));

create policy produtos_ler    on public.produtos for select using (loja_id = public.minha_loja());
create policy produtos_editar on public.produtos for all using (public.pode_editar(loja_id)) with check (public.pode_editar(loja_id));

create policy movimentos_ler   on public.movimentos for select using (loja_id = public.minha_loja());
create policy movimentos_criar on public.movimentos for insert with check (public.pode_editar(loja_id));

create policy caixas_ler    on public.caixas for select using (loja_id = public.minha_loja());
create policy caixas_editar on public.caixas for all using (public.pode_editar(loja_id)) with check (public.pode_editar(loja_id));

create policy vendas_ler    on public.vendas for select using (loja_id = public.minha_loja());
create policy vendas_editar on public.vendas for all using (public.pode_editar(loja_id)) with check (public.pode_editar(loja_id));

create policy venda_itens_ler on public.venda_itens for select
  using (exists (select 1 from public.vendas v where v.id = venda_id and v.loja_id = public.minha_loja()));
create policy venda_itens_criar on public.venda_itens for insert
  with check (exists (select 1 from public.vendas v where v.id = venda_id and public.pode_editar(v.loja_id)));

create policy uso_ia_ler on public.uso_ia for select using (loja_id = public.minha_loja());

-- ---------------------------------------------------------------------
-- REGISTRAR VENDA (atômico: baixa estoque, grava itens e movimentos)
-- itens = [{"produto_id": "...", "quantidade": 2, "preco_unit": 49.9}]
-- ---------------------------------------------------------------------
create or replace function public.registrar_venda(
  p_itens jsonb, p_forma text, p_desconto numeric default 0, p_canal text default 'balcao'
) returns uuid
language plpgsql security invoker set search_path = public as $$
declare
  v_loja uuid := public.minha_loja();
  v_venda uuid;
  v_caixa uuid;
  v_sub numeric := 0;
  v_custo numeric := 0;
  it jsonb;
  p record;
  q int;
begin
  if v_loja is null or not public.pode_editar(v_loja) then
    raise exception 'SEM_ACESSO';
  end if;
  if jsonb_array_length(coalesce(p_itens, '[]')) = 0 then
    raise exception 'VENDA_VAZIA';
  end if;

  select id into v_caixa from public.caixas where loja_id = v_loja and status = 'aberto';

  insert into public.vendas (loja_id, caixa_id, canal, forma_pagamento, subtotal, desconto, total)
  values (v_loja, v_caixa, p_canal, p_forma, 0, 0, 0) returning id into v_venda;

  for it in select * from jsonb_array_elements(p_itens) loop
    q := (it->>'quantidade')::int;
    if q is null or q <= 0 then raise exception 'QUANTIDADE_INVALIDA'; end if;

    select * into p from public.produtos
      where id = (it->>'produto_id')::uuid and loja_id = v_loja and ativo
      for update;
    if not found then raise exception 'PRODUTO_NAO_ENCONTRADO'; end if;
    if p.quantidade < q then
      raise exception 'ESTOQUE_INSUFICIENTE:%', p.nome;
    end if;

    update public.produtos set quantidade = quantidade - q, atualizado_em = now() where id = p.id;

    insert into public.venda_itens (venda_id, produto_id, nome, quantidade, preco_unit, custo_unit)
    values (v_venda, p.id, p.nome, q, coalesce((it->>'preco_unit')::numeric, p.preco), p.custo);

    insert into public.movimentos (loja_id, produto_id, tipo, quantidade, venda_id, motivo)
    values (v_loja, p.id, 'venda', -q, v_venda, 'Venda');

    v_sub := v_sub + q * coalesce((it->>'preco_unit')::numeric, p.preco);
    v_custo := v_custo + q * p.custo;
  end loop;

  p_desconto := least(greatest(coalesce(p_desconto, 0), 0), v_sub);
  update public.vendas
     set subtotal = v_sub, desconto = p_desconto, total = v_sub - p_desconto, custo_total = v_custo
   where id = v_venda;

  return v_venda;
end $$;

-- cancelar venda: devolve o estoque
create or replace function public.cancelar_venda(p_venda uuid) returns void
language plpgsql security invoker set search_path = public as $$
declare
  v_loja uuid := public.minha_loja();
  i record;
begin
  if v_loja is null or not public.pode_editar(v_loja) then raise exception 'SEM_ACESSO'; end if;
  update public.vendas set status = 'cancelada'
   where id = p_venda and loja_id = v_loja and status = 'concluida';
  if not found then raise exception 'VENDA_NAO_ENCONTRADA'; end if;

  for i in select * from public.venda_itens where venda_id = p_venda and produto_id is not null loop
    update public.produtos set quantidade = quantidade + i.quantidade, atualizado_em = now() where id = i.produto_id;
    insert into public.movimentos (loja_id, produto_id, tipo, quantidade, venda_id, motivo)
    values (v_loja, i.produto_id, 'cancelamento', i.quantidade, p_venda, 'Venda cancelada');
  end loop;
end $$;

-- ajuste manual de estoque (entrada / saída / contagem)
create or replace function public.movimentar_estoque(p_produto uuid, p_qtd int, p_tipo text, p_motivo text default null)
returns int
language plpgsql security invoker set search_path = public as $$
declare
  v_loja uuid := public.minha_loja();
  v_nova int;
begin
  if v_loja is null or not public.pode_editar(v_loja) then raise exception 'SEM_ACESSO'; end if;
  if p_tipo not in ('entrada','saida','ajuste') then raise exception 'TIPO_INVALIDO'; end if;

  update public.produtos
     set quantidade = quantidade + p_qtd, atualizado_em = now()
   where id = p_produto and loja_id = v_loja
  returning quantidade into v_nova;
  if not found then raise exception 'PRODUTO_NAO_ENCONTRADO'; end if;

  insert into public.movimentos (loja_id, produto_id, tipo, quantidade, motivo)
  values (v_loja, p_produto, p_tipo, p_qtd, p_motivo);
  return v_nova;
end $$;

-- ---------------------------------------------------------------------
-- IMPORTAR PLANILHA (atômico) e DESFAZER
-- linhas = [{"nome","categoria","codigo_barras","sku","fornecedor","custo","preco","quantidade","estoque_minimo"}]
-- modo_existente = 'somar' | 'substituir' | 'pular'
-- ---------------------------------------------------------------------
create or replace function public.importar_produtos(
  p_linhas jsonb, p_modo text, p_arquivo text, p_mapeamento jsonb
) returns jsonb
language plpgsql security invoker set search_path = public as $$
declare
  v_loja uuid := public.minha_loja();
  v_imp uuid;
  l jsonb;
  ex record;
  v_novo uuid;
  c_criados int := 0; c_atual int := 0; c_ign int := 0;
  v_qtd int;
  v_cod text;
begin
  if v_loja is null or not public.pode_editar(v_loja) then raise exception 'SEM_ACESSO'; end if;
  if p_modo not in ('somar','substituir','pular') then raise exception 'MODO_INVALIDO'; end if;
  if jsonb_array_length(coalesce(p_linhas,'[]')) > 5000 then raise exception 'LIMITE_5000_LINHAS'; end if;

  insert into public.importacoes (loja_id, arquivo, mapeamento) values (v_loja, p_arquivo, p_mapeamento)
  returning id into v_imp;

  for l in select * from jsonb_array_elements(p_linhas) loop
    v_qtd := greatest(coalesce((l->>'quantidade')::int, 0), 0);
    v_cod := nullif(trim(l->>'codigo_barras'), '');

    -- procura produto existente: primeiro pelo código de barras, depois pelo nome
    select * into ex from public.produtos
     where loja_id = v_loja and ativo
       and ((v_cod is not null and codigo_barras = v_cod)
            or (v_cod is null and lower(trim(nome)) = lower(trim(l->>'nome'))))
     limit 1;

    if found then
      if p_modo = 'pular' then
        c_ign := c_ign + 1;
        continue;
      end if;
      update public.produtos set
        custo = coalesce((l->>'custo')::numeric, custo),
        preco = coalesce((l->>'preco')::numeric, preco),
        categoria = coalesce(nullif(l->>'categoria',''), categoria),
        fornecedor = coalesce(nullif(l->>'fornecedor',''), fornecedor),
        quantidade = case when p_modo = 'somar' then quantidade + v_qtd else v_qtd end,
        atualizado_em = now()
      where id = ex.id;
      insert into public.movimentos (loja_id, produto_id, tipo, quantidade, importacao_id, motivo)
      values (v_loja, ex.id, 'importacao',
              case when p_modo = 'somar' then v_qtd else v_qtd - ex.quantidade end,
              v_imp, 'Importação de planilha');
      c_atual := c_atual + 1;
    else
      insert into public.produtos (loja_id, nome, categoria, codigo_barras, sku, fornecedor, custo, preco, quantidade, estoque_minimo, importacao_id)
      values (v_loja, trim(l->>'nome'), nullif(l->>'categoria',''), v_cod, nullif(l->>'sku',''),
              nullif(l->>'fornecedor',''), coalesce((l->>'custo')::numeric, 0), coalesce((l->>'preco')::numeric, 0),
              v_qtd, coalesce((l->>'estoque_minimo')::int, 2), v_imp)
      returning id into v_novo;
      if v_qtd <> 0 then
        insert into public.movimentos (loja_id, produto_id, tipo, quantidade, importacao_id, motivo)
        values (v_loja, v_novo, 'importacao', v_qtd, v_imp, 'Importação de planilha');
      end if;
      c_criados := c_criados + 1;
    end if;
  end loop;

  update public.importacoes set criados = c_criados, atualizados = c_atual, ignorados = c_ign where id = v_imp;
  return jsonb_build_object('id', v_imp, 'criados', c_criados, 'atualizados', c_atual, 'ignorados', c_ign);
end $$;

create or replace function public.desfazer_importacao(p_imp uuid) returns void
language plpgsql security invoker set search_path = public as $$
declare
  v_loja uuid := public.minha_loja();
  m record;
begin
  if v_loja is null or not public.pode_editar(v_loja) then raise exception 'SEM_ACESSO'; end if;
  perform 1 from public.importacoes where id = p_imp and loja_id = v_loja and not desfeita;
  if not found then raise exception 'IMPORTACAO_NAO_ENCONTRADA'; end if;

  -- produtos criados por esta importação e que nunca venderam: remove
  delete from public.produtos p
   where p.importacao_id = p_imp and p.loja_id = v_loja
     and not exists (select 1 from public.venda_itens vi where vi.produto_id = p.id);

  -- produtos que já existiam (ou que já venderam): devolve a quantidade anterior
  for m in select produto_id, sum(quantidade) as q from public.movimentos
            where importacao_id = p_imp group by produto_id loop
    update public.produtos set quantidade = greatest(quantidade - m.q, 0), atualizado_em = now()
     where id = m.produto_id;
    insert into public.movimentos (loja_id, produto_id, tipo, quantidade, motivo)
    select v_loja, m.produto_id, 'ajuste', -m.q, 'Importação desfeita'
     where exists (select 1 from public.produtos where id = m.produto_id);
  end loop;

  update public.importacoes set desfeita = true where id = p_imp;
end $$;

-- conta uso de IA do mês (chamada pelo servidor)
create or replace function public.contar_uso_ia(p_tipo text) returns int
language plpgsql security definer set search_path = public as $$
declare v_loja uuid := public.minha_loja(); v int;
begin
  if v_loja is null then raise exception 'SEM_LOJA'; end if;
  insert into public.uso_ia (loja_id, mes, tipo, quantidade)
  values (v_loja, date_trunc('month', now())::date, p_tipo, 1)
  on conflict (loja_id, mes, tipo) do update set quantidade = uso_ia.quantidade + 1
  returning quantidade into v;
  return v;
end $$;

-- permissões das funções
revoke all on function public.criar_assinatura_teste() from public, anon, authenticated;
grant execute on function public.minha_loja(), public.pode_editar(uuid),
  public.registrar_venda(jsonb, text, numeric, text), public.cancelar_venda(uuid),
  public.movimentar_estoque(uuid, int, text, text),
  public.importar_produtos(jsonb, text, text, jsonb), public.desfazer_importacao(uuid),
  public.contar_uso_ia(text)
  to authenticated;
revoke execute on function public.registrar_venda(jsonb, text, numeric, text), public.cancelar_venda(uuid),
  public.movimentar_estoque(uuid, int, text, text), public.importar_produtos(jsonb, text, text, jsonb),
  public.desfazer_importacao(uuid), public.contar_uso_ia(text) from public, anon;


-- >>>>>>>>>> vitrine.sql <<<<<<<<<<

-- =====================================================================
-- LuvyMetrics v2 — VITRINE ONLINE (Fase 3)
-- Rode DEPOIS do schema.sql. Pode rodar de novo sem quebrar.
-- =====================================================================

-- preço promocional (só na vitrine). Vazio = sem promoção.
alter table public.produtos add column if not exists preco_promocional numeric(12,2);
do $$ begin
  alter table public.produtos add constraint produtos_promo_chk check (preco_promocional is null or (preco_promocional > 0 and preco_promocional < preco));
exception when duplicate_object then null; end $$;

-- configurações do atendente IA
alter table public.lojas add column if not exists atendente_ativo boolean not null default false;
alter table public.lojas add column if not exists atendente_nome  text not null default 'Lia';
alter table public.lojas add column if not exists atendente_tom   text not null default 'acolhedor';
alter table public.lojas add column if not exists atendente_info  text;

-- configurações da vitrine, na própria loja
alter table public.lojas add column if not exists vitrine_ativa      boolean not null default false;
alter table public.lojas add column if not exists vitrine_cor        text not null default 'rosa';
alter table public.lojas add column if not exists vitrine_descricao  text;
alter table public.lojas add column if not exists pix_chave          text;
alter table public.lojas add column if not exists pix_nome           text;
alter table public.lojas add column if not exists entrega_retirada   boolean not null default true;
alter table public.lojas add column if not exists endereco_retirada  text;
alter table public.lojas add column if not exists entrega_local      boolean not null default false;
alter table public.lojas add column if not exists entrega_local_taxa numeric(10,2) not null default 0;
alter table public.lojas add column if not exists entrega_combinar   boolean not null default true;

do $$ begin
  alter table public.lojas add constraint lojas_vitrine_cor_chk check (vitrine_cor in ('rosa','vinho','violeta','noite'));
exception when duplicate_object then null; end $$;

-- ---------------------------------------------------------------------
-- PEDIDOS da vitrine (a cliente final cria; a lojista confirma)
-- ---------------------------------------------------------------------
create table if not exists public.pedidos (
  id               uuid primary key default gen_random_uuid(),
  token            uuid not null unique default gen_random_uuid(),  -- link público do pedido para a cliente
  numero           bigint generated always as identity,
  loja_id          uuid not null references public.lojas(id) on delete cascade,
  cliente_nome     text not null check (length(trim(cliente_nome)) between 2 and 80),
  cliente_whatsapp text not null check (cliente_whatsapp ~ '^[0-9]{10,13}$'),
  entrega          text not null check (entrega in ('retirada','local','combinar')),
  endereco         text,
  observacao       text,
  pagamento        text not null check (pagamento in ('pix','combinar')),
  subtotal         numeric(12,2) not null,
  frete            numeric(12,2) not null default 0,
  total            numeric(12,2) not null,
  status           text not null default 'novo' check (status in ('novo','pago','separado','enviado','entregue','cancelado')),
  venda_id         uuid references public.vendas(id) on delete set null,
  criado_em        timestamptz not null default now(),
  atualizado_em    timestamptz not null default now()
);
create index if not exists pedidos_loja_idx on public.pedidos (loja_id, criado_em desc);

-- (operação em escala) valor do Pix com centavos de identificação e prazos
alter table public.pedidos add column if not exists valor_pix numeric(12,2);
create unique index if not exists pedidos_pix_aberto_uq on public.pedidos (loja_id, valor_pix) where status = 'novo' and valor_pix is not null;

-- menor desconto (1 a 99 centavos) que deixa o valor único entre os pedidos ainda não pagos da loja
create or replace function public.proximo_valor_pix(p_loja uuid, p_total numeric) returns numeric
language plpgsql volatile security definer set search_path = public as $$
declare c int; v numeric;
begin
  for c in 1..99 loop
    v := p_total - c / 100.0;
    exit when v <= 0;
    if not exists (select 1 from public.pedidos where loja_id = p_loja and status = 'novo' and valor_pix = v) then
      return v;
    end if;
  end loop;
  return null; -- sem centavo livre: o pedido fica para confirmar à mão
end $$;
revoke execute on function public.proximo_valor_pix(uuid, numeric) from public, anon, authenticated;

create table if not exists public.pedido_itens (
  id          bigint generated always as identity primary key,
  pedido_id   uuid not null references public.pedidos(id) on delete cascade,
  produto_id  uuid references public.produtos(id) on delete set null,
  nome        text not null,
  quantidade  int not null check (quantidade > 0),
  preco_unit  numeric(12,2) not null
);

alter table public.pedidos      enable row level security;
alter table public.pedido_itens enable row level security;
drop policy if exists pedidos_ler on public.pedidos;
drop policy if exists pedidos_editar on public.pedidos;
drop policy if exists pedido_itens_ler on public.pedido_itens;
create policy pedidos_ler    on public.pedidos for select using (loja_id = public.minha_loja());
create policy pedidos_editar on public.pedidos for update using (public.pode_editar(loja_id)) with check (public.pode_editar(loja_id));
create policy pedido_itens_ler on public.pedido_itens for select
  using (exists (select 1 from public.pedidos p where p.id = pedido_id and p.loja_id = public.minha_loja()));
-- inserir pedido: só pela função criar_pedido (abaixo)

-- a loja pode ter vitrine? (plano com vitrine e em dia)
create or replace function public.vitrine_liberada(p_loja uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from public.assinaturas a
    where a.loja_id = p_loja and a.plano in ('pro','business')
      and ((a.status = 'teste' and a.teste_ate > now()) or a.status = 'ativo'
           or (a.status = 'atrasado' and coalesce(a.pago_ate, now()) + interval '3 days' > now()))
  )
$$;

-- ---------------------------------------------------------------------
-- LEITURA PÚBLICA: dados da vitrine (sem custo, sem dados internos)
-- ---------------------------------------------------------------------
create or replace function public.vitrine_publica(p_slug text) returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare l record;
begin
  select * into l from public.lojas where slug = lower(p_slug);
  if not found then return null; end if;
  if not l.vitrine_ativa or not public.vitrine_liberada(l.id) then
    return jsonb_build_object('fechada', true, 'nome', l.nome);
  end if;
  return jsonb_build_object(
    'fechada', false,
    'nome', l.nome, 'slug', l.slug, 'cidade', l.cidade, 'uf', l.uf,
    'cor', l.vitrine_cor, 'descricao', l.vitrine_descricao, 'whatsapp', l.whatsapp,
    'atendente', jsonb_build_object('ativo', l.atendente_ativo, 'nome', l.atendente_nome, 'tom', l.atendente_tom, 'info', l.atendente_info),
    'pix', l.pix_chave is not null and length(l.pix_chave) > 0,
    'entrega', jsonb_build_object(
      'retirada', l.entrega_retirada, 'endereco_retirada', l.endereco_retirada,
      'local', l.entrega_local, 'local_taxa', l.entrega_local_taxa, 'combinar', l.entrega_combinar),
    'produtos', coalesce((
      select jsonb_agg(jsonb_build_object(
        'id', p.id, 'nome', p.nome, 'categoria', p.categoria,
        'preco', coalesce(p.preco_promocional, p.preco), 'preco_de', case when p.preco_promocional is not null then p.preco end,
        'disponivel', least(p.quantidade, 20), 'foto', p.foto_url) order by p.categoria nulls last, p.nome)
      from public.produtos p
      where p.loja_id = l.id and p.ativo and p.na_vitrine and p.preco > 0
    ), '[]'::jsonb)
  );
end $$;

-- ---------------------------------------------------------------------
-- CRIAR PEDIDO (chamado pela vitrine pública)
-- O preço vem SEMPRE do banco. Não baixa estoque aqui: só confere.
-- O estoque baixa quando a lojista confirma o pagamento.
-- ---------------------------------------------------------------------
create or replace function public.criar_pedido(
  p_slug text, p_itens jsonb, p_nome text, p_whatsapp text,
  p_entrega text, p_endereco text, p_pagamento text, p_obs text
) returns jsonb
language plpgsql volatile security definer set search_path = public as $$
declare
  l record; it jsonb; p record; q int;
  v_ped uuid; v_tok uuid; v_num bigint;
  v_sub numeric := 0; v_frete numeric := 0;
  v_zap text := regexp_replace(coalesce(p_whatsapp, ''), '\D', '', 'g');
begin
  select * into l from public.lojas where slug = lower(p_slug);
  if not found or not l.vitrine_ativa or not public.vitrine_liberada(l.id) then raise exception 'LOJA_FECHADA'; end if;
  if jsonb_typeof(p_itens) <> 'array' or jsonb_array_length(p_itens) not between 1 and 30 then raise exception 'CARRINHO_INVALIDO'; end if;
  if p_entrega not in ('retirada','local','combinar') then raise exception 'ENTREGA_INVALIDA'; end if;
  if (p_entrega = 'retirada' and not l.entrega_retirada) or (p_entrega = 'local' and not l.entrega_local)
     or (p_entrega = 'combinar' and not l.entrega_combinar) then raise exception 'ENTREGA_INVALIDA'; end if;
  if p_entrega = 'local' and length(trim(coalesce(p_endereco, ''))) < 8 then raise exception 'ENDERECO_OBRIGATORIO'; end if;
  if p_pagamento not in ('pix','combinar') then raise exception 'PAGAMENTO_INVALIDO'; end if;
  if p_pagamento = 'pix' and coalesce(l.pix_chave, '') = '' then raise exception 'PAGAMENTO_INVALIDO'; end if;

  -- freio contra abuso: no máximo 5 pedidos do mesmo número em 10 minutos
  if (select count(*) from public.pedidos where loja_id = l.id and cliente_whatsapp = v_zap and criado_em > now() - interval '10 minutes') >= 5 then
    raise exception 'MUITOS_PEDIDOS';
  end if;

  if p_entrega = 'local' then v_frete := l.entrega_local_taxa; end if;

  insert into public.pedidos (loja_id, cliente_nome, cliente_whatsapp, entrega, endereco, observacao, pagamento, subtotal, frete, total)
  values (l.id, trim(p_nome), v_zap, p_entrega, nullif(trim(coalesce(p_endereco, '')), ''), nullif(left(trim(coalesce(p_obs, '')), 300), ''), p_pagamento, 0, v_frete, 0)
  returning id, token, numero into v_ped, v_tok, v_num;

  for it in select * from jsonb_array_elements(p_itens) loop
    q := (it->>'quantidade')::int;
    if q is null or q < 1 or q > 20 then raise exception 'QUANTIDADE_INVALIDA'; end if;
    select * into p from public.produtos
      where id = (it->>'produto_id')::uuid and loja_id = l.id and ativo and na_vitrine and preco > 0;
    if not found then raise exception 'PRODUTO_INDISPONIVEL'; end if;
    if p.quantidade < q then raise exception 'ESTOQUE_INSUFICIENTE:%', p.nome; end if;
    insert into public.pedido_itens (pedido_id, produto_id, nome, quantidade, preco_unit) values (v_ped, p.id, p.nome, q, coalesce(p.preco_promocional, p.preco));
    v_sub := v_sub + q * coalesce(p.preco_promocional, p.preco);
  end loop;

  update public.pedidos set subtotal = v_sub, total = v_sub + v_frete,
    valor_pix = case when p_pagamento = 'pix' then public.proximo_valor_pix(l.id, v_sub + v_frete) end
  where id = v_ped;
  return jsonb_build_object('token', v_tok, 'numero', v_num, 'total', v_sub + v_frete);
end $$;

-- pedido visto pela cliente (pelo link com token)
create or replace function public.pedido_publico(p_token uuid) returns jsonb
language sql stable security definer set search_path = public as $$
  select jsonb_build_object(
    'numero', pe.numero, 'status', pe.status, 'total', pe.total, 'subtotal', pe.subtotal, 'frete', pe.frete,
    'entrega', pe.entrega, 'pagamento', pe.pagamento, 'cliente', pe.cliente_nome, 'criado_em', pe.criado_em,
    'loja', jsonb_build_object('nome', l.nome, 'slug', l.slug, 'cidade', l.cidade, 'cor', l.vitrine_cor, 'whatsapp', l.whatsapp,
                               'pix_chave', l.pix_chave, 'pix_nome', coalesce(l.pix_nome, l.nome), 'endereco_retirada', l.endereco_retirada),
    'itens', (select jsonb_agg(jsonb_build_object('nome', i.nome, 'quantidade', i.quantidade, 'preco', i.preco_unit)) from public.pedido_itens i where i.pedido_id = pe.id)
  )
  from public.pedidos pe join public.lojas l on l.id = pe.loja_id
  where pe.token = p_token
$$;

-- ---------------------------------------------------------------------
-- LOJISTA: confirmar pagamento (baixa estoque e vira venda "vitrine")
-- ---------------------------------------------------------------------
create or replace function public.confirmar_pedido(p_pedido uuid) returns uuid
language plpgsql security invoker set search_path = public as $$
declare pe record; v_venda uuid;
begin
  select * into pe from public.pedidos where id = p_pedido and loja_id = public.minha_loja() for update;
  if not found then raise exception 'PEDIDO_NAO_ENCONTRADO'; end if;
  if pe.status <> 'novo' then raise exception 'PEDIDO_JA_CONFIRMADO'; end if;

  v_venda := public.registrar_venda(
    (select jsonb_agg(jsonb_build_object('produto_id', produto_id, 'quantidade', quantidade, 'preco_unit', preco_unit))
       from public.pedido_itens where pedido_id = pe.id and produto_id is not null),
    case when pe.pagamento = 'pix' then 'pix' else 'outro' end, 0, 'vitrine');

  update public.pedidos set status = 'pago', venda_id = v_venda, atualizado_em = now() where id = pe.id;
  return v_venda;
end $$;

create or replace function public.cancelar_pedido(p_pedido uuid) returns void
language plpgsql security invoker set search_path = public as $$
declare pe record;
begin
  select * into pe from public.pedidos where id = p_pedido and loja_id = public.minha_loja() for update;
  if not found then raise exception 'PEDIDO_NAO_ENCONTRADO'; end if;
  if pe.status = 'cancelado' then return; end if;
  if pe.venda_id is not null then perform public.cancelar_venda(pe.venda_id); end if;  -- devolve o estoque
  update public.pedidos set status = 'cancelado', atualizado_em = now() where id = pe.id;
end $$;

grant execute on function public.vitrine_publica(text), public.pedido_publico(uuid),
  public.criar_pedido(text, jsonb, text, text, text, text, text, text) to anon, authenticated;
-- funções novas nascem executáveis por PUBLIC: tira de todos e libera só para quem deve
revoke execute on function public.confirmar_pedido(uuid), public.cancelar_pedido(uuid), public.vitrine_liberada(uuid) from public, anon;
grant execute on function public.confirmar_pedido(uuid), public.cancelar_pedido(uuid) to authenticated;

-- =====================================================================
-- ACOMPANHAMENTO DO PEDIDO: histórico de status e rastreio
-- =====================================================================
alter table public.pedidos add column if not exists codigo_rastreio text;

create table if not exists public.pedido_eventos (
  id         bigint generated always as identity primary key,
  pedido_id  uuid not null references public.pedidos(id) on delete cascade,
  status     text not null,
  criado_em  timestamptz not null default now()
);
create index if not exists pedido_eventos_idx on public.pedido_eventos (pedido_id, criado_em);
alter table public.pedido_eventos enable row level security;
drop policy if exists pedido_eventos_ler on public.pedido_eventos;
create policy pedido_eventos_ler on public.pedido_eventos for select
  using (exists (select 1 from public.pedidos p where p.id = pedido_id and p.loja_id = public.minha_loja()));

-- registra cada mudança de status automaticamente (inclusive a criação)
create or replace function public.registrar_evento_pedido() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if tg_op = 'INSERT' or new.status is distinct from old.status then
    insert into public.pedido_eventos (pedido_id, status) values (new.id, new.status);
  end if;
  return new;
end $$;
drop trigger if exists trg_pedido_evento on public.pedidos;
create trigger trg_pedido_evento after insert or update of status on public.pedidos
  for each row execute function public.registrar_evento_pedido();
revoke execute on function public.registrar_evento_pedido() from public, anon, authenticated;

-- pedido visto pela cliente: agora com histórico e rastreio
create or replace function public.pedido_publico(p_token uuid) returns jsonb
language sql stable security definer set search_path = public as $$
  select jsonb_build_object(
    'numero', pe.numero, 'status', pe.status, 'total', pe.total, 'subtotal', pe.subtotal, 'frete', pe.frete,
    'entrega', pe.entrega, 'pagamento', pe.pagamento, 'cliente', pe.cliente_nome, 'criado_em', pe.criado_em,
    'rastreio', pe.codigo_rastreio, 'valor_pix', pe.valor_pix,
    'loja', jsonb_build_object('nome', l.nome, 'slug', l.slug, 'cidade', l.cidade, 'cor', l.vitrine_cor, 'whatsapp', l.whatsapp,
                               'pix_chave', l.pix_chave, 'pix_nome', coalesce(l.pix_nome, l.nome), 'endereco_retirada', l.endereco_retirada),
    'itens', (select jsonb_agg(jsonb_build_object('nome', i.nome, 'quantidade', i.quantidade, 'preco', i.preco_unit)) from public.pedido_itens i where i.pedido_id = pe.id),
    'eventos', (select jsonb_agg(jsonb_build_object('status', e.status, 'em', e.criado_em) order by e.criado_em) from public.pedido_eventos e where e.pedido_id = pe.id)
  )
  from public.pedidos pe join public.lojas l on l.id = pe.loja_id
  where pe.token = p_token
$$;
grant execute on function public.pedido_publico(uuid) to anon, authenticated;


-- =====================================================================
-- OPERAÇÃO EM ESCALA: prazos, cancelamento automático e conciliação
-- =====================================================================
alter table public.lojas add column if not exists prazo_pagamento_h int not null default 2;
alter table public.lojas add column if not exists prazo_separar_h   int not null default 24;
alter table public.lojas add column if not exists prazo_entrega_h   int not null default 72;
alter table public.lojas add column if not exists cancelar_apos_h   int not null default 24;

-- cancela os pedidos não pagos depois do prazo (chamado ao abrir a tela de pedidos)
create or replace function public.expirar_pedidos() returns int
language plpgsql security invoker set search_path = public as $$
declare v_loja uuid := public.minha_loja(); n int;
begin
  if v_loja is null or not public.pode_editar(v_loja) then return 0; end if;
  update public.pedidos pe set status = 'cancelado', atualizado_em = now()
   from public.lojas l
   where l.id = pe.loja_id and pe.loja_id = v_loja and pe.status = 'novo'
     and l.cancelar_apos_h > 0 and pe.criado_em < now() - make_interval(hours => l.cancelar_apos_h);
  get diagnostics n = row_count;
  return n;
end $$;

-- lançamentos do extrato já usados (para não confirmar duas vezes)
create table if not exists public.conciliacoes (
  id         bigint generated always as identity primary key,
  loja_id    uuid not null references public.lojas(id) on delete cascade,
  chave      text not null,            -- id do lançamento no banco (FITID) ou data+valor+descrição
  valor      numeric(12,2) not null,
  data       date,
  pedido_id  uuid references public.pedidos(id) on delete set null,
  criado_em  timestamptz not null default now(),
  unique (loja_id, chave)
);
alter table public.conciliacoes enable row level security;
drop policy if exists conciliacoes_ler on public.conciliacoes;
create policy conciliacoes_ler on public.conciliacoes for select using (loja_id = public.minha_loja());
drop policy if exists conciliacoes_criar on public.conciliacoes;
create policy conciliacoes_criar on public.conciliacoes for insert with check (public.pode_editar(loja_id));

-- recebe os créditos do extrato e confirma os pedidos cujo valor do Pix bate exatamente
-- lancamentos = [{"chave":"...","valor":124.67,"data":"2026-11-16","descricao":"PIX RECEBIDO ..."}]
create or replace function public.conciliar_pix(p_lancamentos jsonb) returns jsonb
language plpgsql security invoker set search_path = public as $$
declare
  v_loja uuid := public.minha_loja();
  l jsonb; pe record; v numeric; k text;
  confirmados jsonb := '[]'; sem_pedido jsonb := '[]'; repetidos int := 0; falhas jsonb := '[]';
begin
  if v_loja is null or not public.pode_editar(v_loja) then raise exception 'SEM_ACESSO'; end if;
  if jsonb_array_length(coalesce(p_lancamentos, '[]')) > 3000 then raise exception 'EXTRATO_GRANDE'; end if;

  for l in select * from jsonb_array_elements(p_lancamentos) loop
    v := round((l->>'valor')::numeric, 2);
    k := left(coalesce(l->>'chave', ''), 120);
    continue when v is null or v <= 0 or k = '';
    if exists (select 1 from public.conciliacoes where loja_id = v_loja and chave = k) then
      repetidos := repetidos + 1; continue;
    end if;

    select * into pe from public.pedidos
     where loja_id = v_loja and status = 'novo' and pagamento = 'pix' and valor_pix = v
     order by criado_em limit 1;

    if found then
      begin
        perform public.confirmar_pedido(pe.id);
        insert into public.conciliacoes (loja_id, chave, valor, data, pedido_id) values (v_loja, k, v, (l->>'data')::date, pe.id);
        confirmados := confirmados || jsonb_build_object('numero', pe.numero, 'cliente', pe.cliente_nome, 'valor', v);
      exception when others then
        falhas := falhas || jsonb_build_object('numero', pe.numero, 'motivo', sqlerrm);
      end;
    else
      sem_pedido := sem_pedido || jsonb_build_object('valor', v, 'data', l->>'data', 'descricao', left(coalesce(l->>'descricao', ''), 80));
    end if;
  end loop;

  return jsonb_build_object('confirmados', confirmados, 'sem_pedido', sem_pedido, 'repetidos', repetidos, 'falhas', falhas,
    'pendentes', (select count(*) from public.pedidos where loja_id = v_loja and status = 'novo'));
end $$;

revoke execute on function public.expirar_pedidos(), public.conciliar_pix(jsonb) from public, anon;
grant execute on function public.expirar_pedidos(), public.conciliar_pix(jsonb) to authenticated;


-- =====================================================================
-- INTELIGÊNCIA DO ESTOQUE: o que repor e o que está parado
-- Usa só as vendas da própria loja (balcão + vitrine), nada inventado.
-- =====================================================================
create or replace function public.giro_estoque(p_dias int default 30, p_cobertura int default 30) returns jsonb
language sql stable security invoker set search_path = public as $$
  with vendido as (
    select vi.produto_id,
           sum(vi.quantidade) filter (where v.criado_em >= now() - make_interval(days => p_dias)) as qtd_periodo,
           max(v.criado_em) as ultima_venda
      from public.venda_itens vi join public.vendas v on v.id = vi.venda_id
     where v.loja_id = public.minha_loja() and v.status = 'concluida'
     group by vi.produto_id
  )
  select coalesce(jsonb_agg(jsonb_build_object(
    'id', p.id, 'nome', p.nome, 'categoria', p.categoria, 'fornecedor', p.fornecedor,
    'quantidade', p.quantidade, 'custo', p.custo, 'preco', p.preco, 'preco_promocional', p.preco_promocional,
    'vendidos', coalesce(vd.qtd_periodo, 0),
    'por_dia', round(coalesce(vd.qtd_periodo, 0)::numeric / p_dias, 3),
    'dias_restantes', case when coalesce(vd.qtd_periodo, 0) > 0 then floor(p.quantidade / (vd.qtd_periodo::numeric / p_dias)) end,
    'sugestao', greatest(ceil(coalesce(vd.qtd_periodo, 0)::numeric / p_dias * p_cobertura) - p.quantidade, 0),
    'ultima_venda', vd.ultima_venda,
    'dias_sem_vender', floor(extract(epoch from now() - coalesce(vd.ultima_venda, p.criado_em)) / 86400),
    'valor_parado', p.custo * p.quantidade
  ) order by p.nome), '[]'::jsonb)
  from public.produtos p left join vendido vd on vd.produto_id = p.id
  where p.loja_id = public.minha_loja() and p.ativo
$$;
revoke execute on function public.giro_estoque(int, int) from public, anon;
grant execute on function public.giro_estoque(int, int) to authenticated;


-- =====================================================================
-- ATENDENTE IA: conversas da vitrine, com limite por plano
-- =====================================================================
create table if not exists public.conversas (
  id            uuid primary key default gen_random_uuid(),   -- fica só no navegador da cliente
  loja_id       uuid not null references public.lojas(id) on delete cascade,
  mensagens     int not null default 0,
  chamou_loja   boolean not null default false,
  sugeriu_sacola boolean not null default false,
  criada_em     timestamptz not null default now(),
  atualizada_em timestamptz not null default now()
);
create index if not exists conversas_loja_idx on public.conversas (loja_id, atualizada_em desc);

create table if not exists public.conversa_mensagens (
  id          bigint generated always as identity primary key,
  conversa_id uuid not null references public.conversas(id) on delete cascade,
  papel       text not null check (papel in ('cliente','atendente')),
  texto       text not null,
  criado_em   timestamptz not null default now()
);
create index if not exists conversa_mensagens_idx on public.conversa_mensagens (conversa_id, id);

alter table public.conversas enable row level security;
alter table public.conversa_mensagens enable row level security;
drop policy if exists conversas_ler on public.conversas;
drop policy if exists conversa_mensagens_ler on public.conversa_mensagens;
create policy conversas_ler on public.conversas for select using (loja_id = public.minha_loja());
create policy conversa_mensagens_ler on public.conversa_mensagens for select
  using (exists (select 1 from public.conversas c where c.id = conversa_id and c.loja_id = public.minha_loja()));

-- abre (ou continua) uma conversa. Confere plano, atendente ligado e o limite do mês.
create or replace function public.abrir_conversa(p_slug text, p_conversa uuid) returns jsonb
language plpgsql volatile security definer set search_path = public as $$
declare l record; a record; v_id uuid; v_limite int; v_usadas int; v_msgs int;
begin
  select * into l from public.lojas where slug = lower(p_slug);
  if not found or not l.vitrine_ativa or not l.atendente_ativo or not public.vitrine_liberada(l.id) then
    raise exception 'ATENDENTE_DESLIGADO';
  end if;

  if p_conversa is not null then
    select id, mensagens into v_id, v_msgs from public.conversas where id = p_conversa and loja_id = l.id;
    if found then
      if v_msgs >= 20 then raise exception 'CONVERSA_LONGA'; end if;
      return jsonb_build_object('id', v_id, 'nova', false,
        'historico', coalesce((select jsonb_agg(jsonb_build_object('papel', papel, 'texto', texto) order by id)
                               from (select * from public.conversa_mensagens where conversa_id = v_id order by id desc limit 20) m), '[]'::jsonb));
    end if;
  end if;

  select * into a from public.assinaturas where loja_id = l.id;
  v_limite := case a.plano when 'business' then 500 when 'pro' then 500 else 0 end;
  select count(*) into v_usadas from public.conversas where loja_id = l.id and criada_em >= date_trunc('month', now());
  if v_usadas >= v_limite then raise exception 'LIMITE_MES'; end if;

  insert into public.conversas (loja_id) values (l.id) returning id into v_id;
  return jsonb_build_object('id', v_id, 'nova', true, 'historico', '[]'::jsonb);
end $$;

-- guarda a pergunta e a resposta
create or replace function public.salvar_mensagens(p_conversa uuid, p_cliente text, p_atendente text, p_chamou boolean, p_sacola boolean) returns void
language plpgsql volatile security definer set search_path = public as $$
begin
  perform 1 from public.conversas where id = p_conversa and mensagens < 20;
  if not found then raise exception 'CONVERSA_NAO_ENCONTRADA'; end if;
  insert into public.conversa_mensagens (conversa_id, papel, texto) values
    (p_conversa, 'cliente', left(coalesce(p_cliente, ''), 600)),
    (p_conversa, 'atendente', left(coalesce(p_atendente, ''), 4000));
  update public.conversas set mensagens = mensagens + 2, atualizada_em = now(),
    chamou_loja = chamou_loja or coalesce(p_chamou, false), sugeriu_sacola = sugeriu_sacola or coalesce(p_sacola, false)
   where id = p_conversa;
end $$;

revoke execute on function public.abrir_conversa(text, uuid), public.salvar_mensagens(uuid, text, text, boolean, boolean) from public;
grant execute on function public.abrir_conversa(text, uuid), public.salvar_mensagens(uuid, text, text, boolean, boolean) to anon, authenticated;


-- >>>>>>>>>> fornecedores.sql <<<<<<<<<<

-- =====================================================================
-- LuvyMetrics v2 — MEUS FORNECEDORES (CRM da lojista)
-- Rode DEPOIS do schema.sql e do vitrine.sql. Pode rodar de novo sem quebrar.
-- Liga com os produtos pelo nome do fornecedor (produtos.fornecedor), sem migração.
-- =====================================================================

create table if not exists public.fornecedores (
  id             uuid primary key default gen_random_uuid(),
  loja_id        uuid not null references public.lojas(id) on delete cascade,
  nome           text not null check (char_length(nome) between 1 and 80),
  contato        text check (char_length(contato) <= 80),           -- nome da pessoa/vendedor
  whatsapp       text check (whatsapp ~ '^[0-9]{10,11}$'),
  email          text check (char_length(email) <= 120),
  site           text check (char_length(site) <= 200),
  cidade         text check (char_length(cidade) <= 80),
  prazo_dias     int  check (prazo_dias between 0 and 120),           -- entrega média
  pedido_minimo  numeric(12,2) check (pedido_minimo >= 0),
  pagamento      text check (char_length(pagamento) <= 120),         -- ex.: "Pix à vista 5%, boleto 30 dias"
  nota           int  check (nota between 1 and 5),
  obs            text check (char_length(obs) <= 1000),
  diretorio_id   text,                                               -- veio do diretório do Luvy (id em src/lib/fornecedores.ts)
  ultimo_pedido  date,
  criado_em      timestamptz not null default now(),
  atualizado_em  timestamptz not null default now()
);

create unique index if not exists fornecedores_loja_nome_uq on public.fornecedores (loja_id, lower(nome));

alter table public.fornecedores enable row level security;
drop policy if exists fornecedores_ler on public.fornecedores;
drop policy if exists fornecedores_editar on public.fornecedores;
create policy fornecedores_ler    on public.fornecedores for select using (loja_id = public.minha_loja());
create policy fornecedores_editar on public.fornecedores for all using (public.pode_editar(loja_id)) with check (public.pode_editar(loja_id));

revoke all on public.fornecedores from anon;
grant select, insert, update, delete on public.fornecedores to authenticated;


-- >>>>>>>>>> entrada.sql <<<<<<<<<<

-- =====================================================================
-- LuvyMetrics v2 — ENTRADA DO CLIENTE NOVO
-- 1) canal da venda: balcão, WhatsApp, Instagram (além de vitrine/ia/manual)
-- 2) histórico de vendas importado (alimenta relatórios e "o que repor",
--    sem mexer no estoque atual nem no caixa)
-- Rode DEPOIS de schema.sql e vitrine.sql. Pode rodar de novo sem quebrar.
-- =====================================================================

alter table public.vendas drop constraint if exists vendas_canal_check;
alter table public.vendas add constraint vendas_canal_check
  check (canal in ('balcao','vitrine','ia','manual','whatsapp','instagram','historico'));

alter table public.vendas add column if not exists historico_lote uuid;
create index if not exists vendas_historico_lote_idx on public.vendas (historico_lote) where historico_lote is not null;

-- cancelar venda: histórico importado não se cancela (não baixou estoque); use "desfazer importação"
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

  for i in select * from public.venda_itens where venda_id = p_venda and produto_id is not null loop
    update public.produtos set quantidade = quantidade + i.quantidade, atualizado_em = now() where id = i.produto_id;
    insert into public.movimentos (loja_id, produto_id, tipo, quantidade, venda_id, motivo)
    values (v_loja, i.produto_id, 'cancelamento', i.quantidade, p_venda, 'Venda cancelada');
  end loop;
end $$;

-- importar histórico: linhas = [{"data":"AAAA-MM-DD","produto":"...","codigo":"...","quantidade":2,"valor":49.8}]
-- "valor" é o total da linha (quantidade x preço). Liga ao produto por código de barras/SKU ou pelo nome.
create or replace function public.importar_historico(p_linhas jsonb) returns jsonb
language plpgsql security invoker set search_path = public as $$
declare
  v_loja uuid := public.minha_loja();
  v_lote uuid := gen_random_uuid();
  v_venda uuid;
  l jsonb;
  v_data date;
  v_qtd int;
  v_valor numeric;
  v_nome text;
  v_cod text;
  v_pid uuid;
  v_pnome text;
  v_pcusto numeric;
  n_vendas int := 0;
  n_ligados int := 0;
  n_ignoradas int := 0;
begin
  if v_loja is null or not public.pode_editar(v_loja) then raise exception 'SEM_ACESSO'; end if;
  if jsonb_typeof(p_linhas) <> 'array' or jsonb_array_length(p_linhas) = 0 then raise exception 'PLANILHA_VAZIA'; end if;
  if jsonb_array_length(p_linhas) > 20000 then raise exception 'PLANILHA_GRANDE'; end if;

  for l in select * from jsonb_array_elements(p_linhas) loop
    begin
      v_data := (l->>'data')::date;
    exception when others then v_data := null; end;
    v_qtd := coalesce(nullif(l->>'quantidade','')::numeric, 1)::int;
    v_valor := nullif(l->>'valor','')::numeric;
    v_nome := nullif(trim(left(l->>'produto', 160)), '');
    v_cod := nullif(trim(left(l->>'codigo', 40)), '');

    -- linha sem data válida, sem produto, quantidade ou valor estranhos: ignora (não trava a importação)
    if v_data is null or v_data > current_date or v_data < current_date - 1100
       or v_nome is null or v_qtd is null or v_qtd <= 0 or v_qtd > 100000
       or v_valor is null or v_valor < 0 or v_valor > 10000000 then
      n_ignoradas := n_ignoradas + 1;
      continue;
    end if;

    v_pid := null; v_pnome := null; v_pcusto := null;
    if v_cod is not null then
      select id, nome, custo into v_pid, v_pnome, v_pcusto from public.produtos
       where loja_id = v_loja and (codigo_barras = v_cod or sku = v_cod) limit 1;
    end if;
    if v_pid is null then
      select id, nome, custo into v_pid, v_pnome, v_pcusto from public.produtos
       where loja_id = v_loja and lower(trim(nome)) = lower(v_nome) limit 1;
    end if;
    if v_pid is not null then n_ligados := n_ligados + 1; end if;

    insert into public.vendas (loja_id, caixa_id, canal, forma_pagamento, subtotal, desconto, total, custo_total, status, criado_em, historico_lote)
    values (v_loja, null, 'historico', 'outro', v_valor, 0, v_valor, coalesce(v_pcusto, 0) * v_qtd, 'concluida',
            (v_data + time '12:00') at time zone 'America/Sao_Paulo', v_lote)
    returning id into v_venda;

    insert into public.venda_itens (venda_id, produto_id, nome, quantidade, preco_unit, custo_unit)
    values (v_venda, v_pid, coalesce(v_pnome, v_nome), v_qtd, round(v_valor / v_qtd, 2), coalesce(v_pcusto, 0));
    n_vendas := n_vendas + 1;
  end loop;

  if n_vendas = 0 then raise exception 'NENHUMA_LINHA_VALIDA'; end if;
  return jsonb_build_object('lote', v_lote, 'vendas', n_vendas, 'ligados', n_ligados, 'sem_produto', n_vendas - n_ligados, 'ignoradas', n_ignoradas);
end $$;

create or replace function public.desfazer_historico(p_lote uuid) returns int
language plpgsql security invoker set search_path = public as $$
declare
  v_loja uuid := public.minha_loja();
  n int;
begin
  if v_loja is null or not public.pode_editar(v_loja) then raise exception 'SEM_ACESSO'; end if;
  delete from public.vendas where loja_id = v_loja and historico_lote = p_lote and canal = 'historico';
  get diagnostics n = row_count;
  return n;
end $$;

-- lotes importados (para a tela mostrar e permitir desfazer)
create or replace function public.lotes_historico() returns jsonb
language sql stable security invoker set search_path = public as $$
  select coalesce(jsonb_agg(x order by x->>'ate' desc), '[]'::jsonb) from (
    select jsonb_build_object('lote', historico_lote, 'vendas', count(*), 'total', sum(total),
                              'de', min(criado_em), 'ate', max(criado_em)) x
      from public.vendas
     where loja_id = public.minha_loja() and historico_lote is not null
     group by historico_lote
  ) t
$$;

revoke execute on function public.importar_historico(jsonb), public.desfazer_historico(uuid), public.lotes_historico() from public, anon;
grant execute on function public.importar_historico(jsonb), public.desfazer_historico(uuid), public.lotes_historico() to authenticated;


-- >>>>>>>>>> mercadopago.sql <<<<<<<<<<

-- =====================================================================
-- LuvyMetrics v2 — MERCADO PAGO NA VITRINE + VITRINE COMPLETA
-- A lojista conecta a PRÓPRIA conta do Mercado Pago. O dinheiro cai direto
-- na conta dela; o Luvy só cria a cobrança e recebe o aviso de pago.
-- Rode DEPOIS de schema.sql e vitrine.sql. Pode rodar de novo sem quebrar.
-- =====================================================================

-- ---------- vitrine: mais cores e mais informações ----------
alter table public.lojas drop constraint if exists lojas_vitrine_cor_chk;
alter table public.lojas add constraint lojas_vitrine_cor_chk
  check (vitrine_cor in ('rosa','vinho','violeta','noite','nude','esmeralda','coral','oceano'));
alter table public.lojas add column if not exists vitrine_instagram text check (vitrine_instagram ~ '^[A-Za-z0-9._]{1,30}$');
alter table public.lojas add column if not exists vitrine_horario   text check (char_length(vitrine_horario) <= 80);
alter table public.lojas add column if not exists vitrine_sobre     text check (char_length(vitrine_sobre) <= 400);

-- ---------- Mercado Pago: estado visível da conexão ----------
alter table public.lojas add column if not exists mp_ativo     boolean not null default false;
alter table public.lojas add column if not exists mp_conta     text;   -- apelido da conta conectada (só para mostrar)
alter table public.lojas add column if not exists mp_descritor text check (mp_descritor ~ '^[A-Za-z0-9 ]{1,13}$'); -- nome na fatura do cartão

-- o token fica numa tabela que NINGUÉM lê pelo app: RLS ligado e sem políticas.
-- só o servidor (service role) grava e lê, e o token vai criptografado.
create table if not exists public.loja_segredos (
  loja_id        uuid primary key references public.lojas(id) on delete cascade,
  mp_token       text not null,
  mp_usuario     text,
  atualizado_em  timestamptz not null default now()
);
alter table public.loja_segredos enable row level security;
revoke all on public.loja_segredos from public, anon, authenticated;

-- ---------- pedidos pagos pelo Mercado Pago ----------
alter table public.pedidos drop constraint if exists pedidos_pagamento_check;
alter table public.pedidos add constraint pedidos_pagamento_check check (pagamento in ('pix','combinar','mercadopago'));
alter table public.pedidos add column if not exists mp_link      text;   -- página de pagamento do Mercado Pago
alter table public.pedidos add column if not exists mp_pagamento text;   -- id do pagamento aprovado
alter table public.pedidos add column if not exists pago_por     text;   -- como a cliente pagou de fato: pix, credito, debito, outro

-- ---------- vitrine pública: inclui Mercado Pago e os campos novos ----------
create or replace function public.vitrine_publica(p_slug text) returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare l record;
begin
  select * into l from public.lojas where slug = lower(p_slug);
  if not found then return null; end if;
  if not l.vitrine_ativa or not public.vitrine_liberada(l.id) then
    return jsonb_build_object('fechada', true, 'nome', l.nome);
  end if;
  return jsonb_build_object(
    'fechada', false,
    'nome', l.nome, 'slug', l.slug, 'cidade', l.cidade, 'uf', l.uf,
    'cor', l.vitrine_cor, 'descricao', l.vitrine_descricao, 'whatsapp', l.whatsapp,
    'instagram', l.vitrine_instagram, 'horario', l.vitrine_horario, 'sobre', l.vitrine_sobre,
    'atendente', jsonb_build_object('ativo', l.atendente_ativo, 'nome', l.atendente_nome, 'tom', l.atendente_tom, 'info', l.atendente_info),
    'pix', l.pix_chave is not null and length(l.pix_chave) > 0,
    'mercadopago', l.mp_ativo,
    'entrega', jsonb_build_object(
      'retirada', l.entrega_retirada, 'endereco_retirada', l.endereco_retirada,
      'local', l.entrega_local, 'local_taxa', l.entrega_local_taxa, 'combinar', l.entrega_combinar),
    'produtos', coalesce((
      select jsonb_agg(jsonb_build_object(
        'id', p.id, 'nome', p.nome, 'categoria', p.categoria,
        'preco', coalesce(p.preco_promocional, p.preco), 'preco_de', case when p.preco_promocional is not null then p.preco end,
        'disponivel', least(p.quantidade, 20), 'foto', p.foto_url) order by p.categoria nulls last, p.nome)
      from public.produtos p
      where p.loja_id = l.id and p.ativo and p.na_vitrine and p.preco > 0
    ), '[]'::jsonb)
  );
end $$;

-- ---------- criar pedido: aceita "mercadopago" quando a loja conectou ----------
create or replace function public.criar_pedido(
  p_slug text, p_itens jsonb, p_nome text, p_whatsapp text,
  p_entrega text, p_endereco text, p_pagamento text, p_obs text
) returns jsonb
language plpgsql volatile security definer set search_path = public as $$
declare
  l record; it jsonb; p record; q int;
  v_ped uuid; v_tok uuid; v_num bigint;
  v_sub numeric := 0; v_frete numeric := 0;
  v_zap text := regexp_replace(coalesce(p_whatsapp, ''), '\D', '', 'g');
begin
  select * into l from public.lojas where slug = lower(p_slug);
  if not found or not l.vitrine_ativa or not public.vitrine_liberada(l.id) then raise exception 'LOJA_FECHADA'; end if;
  if jsonb_typeof(p_itens) <> 'array' or jsonb_array_length(p_itens) not between 1 and 30 then raise exception 'CARRINHO_INVALIDO'; end if;
  if p_entrega not in ('retirada','local','combinar') then raise exception 'ENTREGA_INVALIDA'; end if;
  if (p_entrega = 'retirada' and not l.entrega_retirada) or (p_entrega = 'local' and not l.entrega_local)
     or (p_entrega = 'combinar' and not l.entrega_combinar) then raise exception 'ENTREGA_INVALIDA'; end if;
  if p_entrega = 'local' and length(trim(coalesce(p_endereco, ''))) < 8 then raise exception 'ENDERECO_OBRIGATORIO'; end if;
  if p_pagamento not in ('pix','combinar','mercadopago') then raise exception 'PAGAMENTO_INVALIDO'; end if;
  if p_pagamento = 'pix' and coalesce(l.pix_chave, '') = '' then raise exception 'PAGAMENTO_INVALIDO'; end if;
  if p_pagamento = 'mercadopago' and not l.mp_ativo then raise exception 'PAGAMENTO_INVALIDO'; end if;

  if (select count(*) from public.pedidos where loja_id = l.id and cliente_whatsapp = v_zap and criado_em > now() - interval '10 minutes') >= 5 then
    raise exception 'MUITOS_PEDIDOS';
  end if;

  if p_entrega = 'local' then v_frete := l.entrega_local_taxa; end if;

  insert into public.pedidos (loja_id, cliente_nome, cliente_whatsapp, entrega, endereco, observacao, pagamento, subtotal, frete, total)
  values (l.id, trim(p_nome), v_zap, p_entrega, nullif(trim(coalesce(p_endereco, '')), ''), nullif(left(trim(coalesce(p_obs, '')), 300), ''), p_pagamento, 0, v_frete, 0)
  returning id, token, numero into v_ped, v_tok, v_num;

  for it in select * from jsonb_array_elements(p_itens) loop
    q := (it->>'quantidade')::int;
    if q is null or q < 1 or q > 20 then raise exception 'QUANTIDADE_INVALIDA'; end if;
    select * into p from public.produtos
      where id = (it->>'produto_id')::uuid and loja_id = l.id and ativo and na_vitrine and preco > 0;
    if not found then raise exception 'PRODUTO_INDISPONIVEL'; end if;
    if p.quantidade < q then raise exception 'ESTOQUE_INSUFICIENTE:%', p.nome; end if;
    insert into public.pedido_itens (pedido_id, produto_id, nome, quantidade, preco_unit) values (v_ped, p.id, p.nome, q, coalesce(p.preco_promocional, p.preco));
    v_sub := v_sub + q * coalesce(p.preco_promocional, p.preco);
  end loop;

  update public.pedidos set subtotal = v_sub, total = v_sub + v_frete,
    valor_pix = case when p_pagamento = 'pix' then public.proximo_valor_pix(l.id, v_sub + v_frete) end
  where id = v_ped;
  return jsonb_build_object('token', v_tok, 'numero', v_num, 'total', v_sub + v_frete);
end $$;

-- ---------- pedido visto pela cliente: link do Mercado Pago enquanto não pagou ----------
create or replace function public.pedido_publico(p_token uuid) returns jsonb
language sql stable security definer set search_path = public as $$
  select jsonb_build_object(
    'numero', pe.numero, 'status', pe.status, 'total', pe.total, 'subtotal', pe.subtotal, 'frete', pe.frete,
    'entrega', pe.entrega, 'pagamento', pe.pagamento, 'cliente', pe.cliente_nome, 'criado_em', pe.criado_em,
    'rastreio', pe.codigo_rastreio, 'valor_pix', pe.valor_pix,
    'mp_link', case when pe.status = 'novo' then pe.mp_link end, 'pago_por', pe.pago_por,
    'loja', jsonb_build_object('nome', l.nome, 'slug', l.slug, 'cidade', l.cidade, 'cor', l.vitrine_cor, 'whatsapp', l.whatsapp,
                               'pix_chave', l.pix_chave, 'pix_nome', coalesce(l.pix_nome, l.nome), 'endereco_retirada', l.endereco_retirada),
    'itens', (select jsonb_agg(jsonb_build_object('nome', i.nome, 'quantidade', i.quantidade, 'preco', i.preco_unit)) from public.pedido_itens i where i.pedido_id = pe.id),
    'eventos', (select jsonb_agg(jsonb_build_object('status', e.status, 'em', e.criado_em) order by e.criado_em) from public.pedido_eventos e where e.pedido_id = pe.id)
  )
  from public.pedidos pe join public.lojas l on l.id = pe.loja_id
  where pe.token = p_token
$$;
grant execute on function public.pedido_publico(uuid) to anon, authenticated;

-- ---------- confirmação automática (chamada só pelo servidor, depois de consultar o Mercado Pago) ----------
-- Idempotente: se o pedido já foi pago, não faz nada. Baixa o estoque e registra a venda "vitrine".
create or replace function public.confirmar_pedido_mp(p_token uuid, p_pagamento text, p_valor numeric, p_forma text) returns text
language plpgsql security definer set search_path = public as $$
declare pe record; i record; v_venda uuid; v_custo numeric := 0; v_pid uuid; v_cu numeric;
begin
  select * into pe from public.pedidos where token = p_token for update;
  if not found then return 'PEDIDO_NAO_ENCONTRADO'; end if;
  if pe.status <> 'novo' then return 'JA_CONFIRMADO'; end if;
  if pe.pagamento <> 'mercadopago' then return 'NAO_E_MERCADOPAGO'; end if;
  if p_valor + 0.009 < pe.total then return 'VALOR_MENOR'; end if;

  insert into public.vendas (loja_id, caixa_id, canal, forma_pagamento, subtotal, desconto, total, custo_total)
  values (pe.loja_id, null, 'vitrine', case when p_forma in ('pix','credito','debito') then p_forma else 'outro' end, pe.total, 0, pe.total, 0)
  returning id into v_venda;

  for i in select * from public.pedido_itens where pedido_id = pe.id loop
    v_pid := null; v_cu := 0;
    select id, custo into v_pid, v_cu from public.produtos where id = i.produto_id and loja_id = pe.loja_id for update;
    if v_pid is not null then
      -- já está pago: baixa mesmo que alguém tenha vendido no balcão no meio do caminho (nunca abaixo de zero)
      update public.produtos set quantidade = greatest(quantidade - i.quantidade, 0), atualizado_em = now() where id = v_pid;
      insert into public.movimentos (loja_id, produto_id, tipo, quantidade, venda_id, motivo)
      values (pe.loja_id, v_pid, 'venda', -i.quantidade, v_venda, 'Pedido da vitrine pago no Mercado Pago');
    end if;
    insert into public.venda_itens (venda_id, produto_id, nome, quantidade, preco_unit, custo_unit)
    values (v_venda, i.produto_id, i.nome, i.quantidade, i.preco_unit, coalesce(v_cu, 0));
    v_custo := v_custo + i.quantidade * coalesce(v_cu, 0);
  end loop;
  update public.vendas set custo_total = v_custo where id = v_venda;

  update public.pedidos set status = 'pago', venda_id = v_venda, mp_pagamento = left(p_pagamento, 40),
    pago_por = case when p_forma in ('pix','credito','debito') then p_forma else 'outro' end, atualizado_em = now()
  where id = pe.id;
  return 'CONFIRMADO';
end $$;
revoke execute on function public.confirmar_pedido_mp(uuid, text, numeric, text) from public, anon, authenticated;
grant execute on function public.confirmar_pedido_mp(uuid, text, numeric, text) to service_role;


-- >>>>>>>>>> vitrine2.sql <<<<<<<<<<

-- =====================================================================
-- LuvyMetrics v2 — VITRINE PERSONALIZÁVEL + ENTREGA PARA O BRASIL TODO
-- Logo, foto de capa, fotos e descrição dos produtos, destaques,
-- prazos de entrega e frete por região (com frete grátis acima de um valor).
-- Rode DEPOIS de mercadopago.sql. Pode rodar de novo sem quebrar.
-- =====================================================================

-- ---------- produtos: fotos, descrição e destaque ----------
alter table public.produtos add column if not exists descricao text check (char_length(descricao) <= 1000);
alter table public.produtos add column if not exists fotos     jsonb not null default '[]'::jsonb;
alter table public.produtos add column if not exists destaque  boolean not null default false;
do $$ begin
  alter table public.produtos add constraint produtos_fotos_chk check (jsonb_typeof(fotos) = 'array' and jsonb_array_length(fotos) <= 4);
exception when duplicate_object then null; end $$;

-- ---------- loja: identidade visual e entrega ----------
alter table public.lojas add column if not exists vitrine_logo       text;
alter table public.lojas add column if not exists vitrine_capa       text;
alter table public.lojas add column if not exists entrega_brasil     boolean not null default false;
-- {"N":{"valor":30,"prazo":"8 a 12 dias úteis"}, "NE":..., "CO":..., "SE":..., "S":...}  (região sem valor = não atende)
alter table public.lojas add column if not exists frete_regioes      jsonb not null default '{}'::jsonb;
alter table public.lojas add column if not exists frete_gratis_acima numeric(10,2) check (frete_gratis_acima is null or frete_gratis_acima > 0);
alter table public.lojas add column if not exists prazo_retirada     text check (char_length(prazo_retirada) <= 60);
alter table public.lojas add column if not exists prazo_local        text check (char_length(prazo_local) <= 60);

-- ---------- pedido: CEP e estado de destino ----------
alter table public.pedidos drop constraint if exists pedidos_entrega_check;
alter table public.pedidos add constraint pedidos_entrega_check check (entrega in ('retirada','local','combinar','brasil'));
alter table public.pedidos add column if not exists cep text check (cep ~ '^[0-9]{8}$');
alter table public.pedidos add column if not exists uf  text;

-- ---------- imagens: pasta pública "vitrine" (só o servidor grava) ----------
do $$ begin
  if exists (select 1 from information_schema.schemata where schema_name = 'storage') then
    insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
    values ('vitrine', 'vitrine', true, 3145728, array['image/webp'])
    on conflict (id) do nothing;
  end if;
end $$;

-- ---------- CEP → estado → região (faixas oficiais de CEP) ----------
create or replace function public.cep_uf(p_cep text) returns text
language sql immutable set search_path = public as $$
  select case
    when n between 1000000 and 19999999 then 'SP'
    when n between 20000000 and 28999999 then 'RJ'
    when n between 29000000 and 29999999 then 'ES'
    when n between 30000000 and 39999999 then 'MG'
    when n between 40000000 and 48999999 then 'BA'
    when n between 49000000 and 49999999 then 'SE'
    when n between 50000000 and 56999999 then 'PE'
    when n between 57000000 and 57999999 then 'AL'
    when n between 58000000 and 58999999 then 'PB'
    when n between 59000000 and 59999999 then 'RN'
    when n between 60000000 and 63999999 then 'CE'
    when n between 64000000 and 64999999 then 'PI'
    when n between 65000000 and 65999999 then 'MA'
    when n between 66000000 and 68899999 then 'PA'
    when n between 68900000 and 68999999 then 'AP'
    when n between 69000000 and 69299999 then 'AM'
    when n between 69300000 and 69399999 then 'RR'
    when n between 69400000 and 69899999 then 'AM'
    when n between 69900000 and 69999999 then 'AC'
    when n between 70000000 and 72799999 then 'DF'
    when n between 72800000 and 72999999 then 'GO'
    when n between 73000000 and 73699999 then 'DF'
    when n between 73700000 and 76799999 then 'GO'
    when n between 76800000 and 76999999 then 'RO'
    when n between 77000000 and 77999999 then 'TO'
    when n between 78000000 and 78899999 then 'MT'
    when n between 79000000 and 79999999 then 'MS'
    when n between 80000000 and 87999999 then 'PR'
    when n between 88000000 and 89999999 then 'SC'
    when n between 90000000 and 99999999 then 'RS'
  end
  from (select case when p_cep ~ '^[0-9]{8}$' then p_cep::int end as n) c
$$;

create or replace function public.uf_regiao(p_uf text) returns text
language sql immutable set search_path = public as $$
  select case
    when p_uf in ('AC','AP','AM','PA','RO','RR','TO') then 'N'
    when p_uf in ('AL','BA','CE','MA','PB','PE','PI','RN','SE') then 'NE'
    when p_uf in ('DF','GO','MT','MS') then 'CO'
    when p_uf in ('ES','MG','RJ','SP') then 'SE'
    when p_uf in ('PR','RS','SC') then 'S'
  end
$$;
grant execute on function public.cep_uf(text), public.uf_regiao(text) to anon, authenticated;

-- ---------- vitrine pública: tudo que a vitrine mostra ----------
create or replace function public.vitrine_publica(p_slug text) returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare l record;
begin
  select * into l from public.lojas where slug = lower(p_slug);
  if not found then return null; end if;
  if not l.vitrine_ativa or not public.vitrine_liberada(l.id) then
    return jsonb_build_object('fechada', true, 'nome', l.nome);
  end if;
  return jsonb_build_object(
    'fechada', false,
    'nome', l.nome, 'slug', l.slug, 'cidade', l.cidade, 'uf', l.uf,
    'cor', l.vitrine_cor, 'descricao', l.vitrine_descricao, 'whatsapp', l.whatsapp,
    'instagram', l.vitrine_instagram, 'horario', l.vitrine_horario, 'sobre', l.vitrine_sobre,
    'logo', l.vitrine_logo, 'capa', l.vitrine_capa,
    'atendente', jsonb_build_object('ativo', l.atendente_ativo, 'nome', l.atendente_nome, 'tom', l.atendente_tom, 'info', l.atendente_info),
    'pix', l.pix_chave is not null and length(l.pix_chave) > 0,
    'mercadopago', l.mp_ativo,
    'entrega', jsonb_build_object(
      'retirada', l.entrega_retirada, 'endereco_retirada', l.endereco_retirada, 'prazo_retirada', l.prazo_retirada,
      'local', l.entrega_local, 'local_taxa', l.entrega_local_taxa, 'prazo_local', l.prazo_local,
      'combinar', l.entrega_combinar,
      'brasil', l.entrega_brasil, 'regioes', l.frete_regioes, 'gratis_acima', l.frete_gratis_acima),
    'produtos', coalesce((
      select jsonb_agg(jsonb_build_object(
        'id', p.id, 'nome', p.nome, 'categoria', p.categoria, 'descricao', p.descricao,
        'preco', coalesce(p.preco_promocional, p.preco), 'preco_de', case when p.preco_promocional is not null then p.preco end,
        'disponivel', least(p.quantidade, 20), 'foto', coalesce(p.fotos->>0, p.foto_url), 'fotos', p.fotos, 'destaque', p.destaque)
        order by p.destaque desc, p.categoria nulls last, p.nome)
      from public.produtos p
      where p.loja_id = l.id and p.ativo and p.na_vitrine and p.preco > 0
    ), '[]'::jsonb)
  );
end $$;

-- ---------- criar pedido: entrega "brasil" com frete pela região do CEP ----------
drop function if exists public.criar_pedido(text, jsonb, text, text, text, text, text, text);
create or replace function public.criar_pedido(
  p_slug text, p_itens jsonb, p_nome text, p_whatsapp text,
  p_entrega text, p_endereco text, p_pagamento text, p_obs text, p_cep text default null
) returns jsonb
language plpgsql volatile security definer set search_path = public as $$
declare
  l record; it jsonb; p record; q int;
  v_ped uuid; v_tok uuid; v_num bigint;
  v_sub numeric := 0; v_frete numeric := 0;
  v_zap text := regexp_replace(coalesce(p_whatsapp, ''), '\D', '', 'g');
  v_cep text := nullif(regexp_replace(coalesce(p_cep, ''), '\D', '', 'g'), '');
  v_uf text; v_reg jsonb;
begin
  select * into l from public.lojas where slug = lower(p_slug);
  if not found or not l.vitrine_ativa or not public.vitrine_liberada(l.id) then raise exception 'LOJA_FECHADA'; end if;
  if jsonb_typeof(p_itens) <> 'array' or jsonb_array_length(p_itens) not between 1 and 30 then raise exception 'CARRINHO_INVALIDO'; end if;
  if p_entrega not in ('retirada','local','combinar','brasil') then raise exception 'ENTREGA_INVALIDA'; end if;
  if (p_entrega = 'retirada' and not l.entrega_retirada) or (p_entrega = 'local' and not l.entrega_local)
     or (p_entrega = 'combinar' and not l.entrega_combinar) or (p_entrega = 'brasil' and not l.entrega_brasil) then raise exception 'ENTREGA_INVALIDA'; end if;
  if p_entrega in ('local','brasil') and length(trim(coalesce(p_endereco, ''))) < 8 then raise exception 'ENDERECO_OBRIGATORIO'; end if;
  if p_entrega = 'brasil' then
    v_uf := public.cep_uf(v_cep);
    if v_uf is null then raise exception 'CEP_INVALIDO'; end if;
    v_reg := l.frete_regioes -> public.uf_regiao(v_uf);
    if v_reg is null or jsonb_typeof(v_reg -> 'valor') <> 'number' then raise exception 'REGIAO_NAO_ATENDIDA'; end if;
  end if;
  if p_pagamento not in ('pix','combinar','mercadopago') then raise exception 'PAGAMENTO_INVALIDO'; end if;
  if p_pagamento = 'pix' and coalesce(l.pix_chave, '') = '' then raise exception 'PAGAMENTO_INVALIDO'; end if;
  if p_pagamento = 'mercadopago' and not l.mp_ativo then raise exception 'PAGAMENTO_INVALIDO'; end if;

  if (select count(*) from public.pedidos where loja_id = l.id and cliente_whatsapp = v_zap and criado_em > now() - interval '10 minutes') >= 5 then
    raise exception 'MUITOS_PEDIDOS';
  end if;

  insert into public.pedidos (loja_id, cliente_nome, cliente_whatsapp, entrega, endereco, observacao, pagamento, subtotal, frete, total, cep, uf)
  values (l.id, trim(p_nome), v_zap, p_entrega, nullif(trim(coalesce(p_endereco, '')), ''), nullif(left(trim(coalesce(p_obs, '')), 300), ''), p_pagamento, 0, 0, 0,
          case when p_entrega = 'brasil' then v_cep end, v_uf)
  returning id, token, numero into v_ped, v_tok, v_num;

  for it in select * from jsonb_array_elements(p_itens) loop
    q := (it->>'quantidade')::int;
    if q is null or q < 1 or q > 20 then raise exception 'QUANTIDADE_INVALIDA'; end if;
    select * into p from public.produtos
      where id = (it->>'produto_id')::uuid and loja_id = l.id and ativo and na_vitrine and preco > 0;
    if not found then raise exception 'PRODUTO_INDISPONIVEL'; end if;
    if p.quantidade < q then raise exception 'ESTOQUE_INSUFICIENTE:%', p.nome; end if;
    insert into public.pedido_itens (pedido_id, produto_id, nome, quantidade, preco_unit) values (v_ped, p.id, p.nome, q, coalesce(p.preco_promocional, p.preco));
    v_sub := v_sub + q * coalesce(p.preco_promocional, p.preco);
  end loop;

  -- frete depois do subtotal (por causa do frete grátis)
  if p_entrega = 'local' then v_frete := l.entrega_local_taxa;
  elsif p_entrega = 'brasil' then v_frete := (v_reg ->> 'valor')::numeric;
  end if;
  if p_entrega in ('local','brasil') and l.frete_gratis_acima is not null and v_sub >= l.frete_gratis_acima then v_frete := 0; end if;
  v_frete := greatest(coalesce(v_frete, 0), 0);

  update public.pedidos set subtotal = v_sub, frete = v_frete, total = v_sub + v_frete,
    valor_pix = case when p_pagamento = 'pix' then public.proximo_valor_pix(l.id, v_sub + v_frete) end
  where id = v_ped;
  return jsonb_build_object('token', v_tok, 'numero', v_num, 'total', v_sub + v_frete, 'frete', v_frete);
end $$;
grant execute on function public.criar_pedido(text, jsonb, text, text, text, text, text, text, text) to anon, authenticated;


-- >>>>>>>>>> relatorio.sql <<<<<<<<<<

-- LuvyMetrics · Histórico de vendas (rodar depois de entrada.sql)
-- Uma consulta só, que devolve tudo que a tela /vendas/historico precisa:
--   períodos (hoje, semana, mês, ano) comparados com o mesmo trecho do período anterior,
--   faturamento mês a mês (24 meses), dias da semana, horários e produtos por temporada.
-- Roda como a própria lojista (security invoker): a RLS de vendas continua valendo.
-- Horário de Brasília. Vendas importadas do histórico entram em tudo, menos nos horários
-- (a planilha não traz hora, elas ficam todas ao meio-dia).

create or replace function public.relatorio_vendas()
returns jsonb
language sql
stable
security invoker
set search_path = public
as $$
with agora as (
  select (now() at time zone 'America/Sao_Paulo') as n
), lim as (
  select n,
         least(date_trunc('year', n) - interval '1 year', date_trunc('month', n) - interval '23 months') as desde
  from agora
), base as (
  select v.id, v.total::numeric as total, v.custo_total::numeric as custo, v.canal,
         (v.criado_em at time zone 'America/Sao_Paulo') as t
  from vendas v, lim
  where v.loja_id = public.minha_loja()
    and v.status = 'concluida'
    and v.criado_em >= (lim.desde at time zone 'America/Sao_Paulo')
), periodos as (
  select p.id, p.ini, p.fim, p.ini_ant, p.fim_ant
  from lim, lateral (values
    ('hoje',   date_trunc('day', n),   n, date_trunc('day', n) - interval '1 day',    n - interval '1 day'),
    ('semana', date_trunc('week', n),  n, date_trunc('week', n) - interval '7 days',  n - interval '7 days'),
    ('mes',    date_trunc('month', n), n, date_trunc('month', n) - interval '1 month', n - interval '1 month'),
    ('ano',    date_trunc('year', n),  n, date_trunc('year', n) - interval '1 year',  n - interval '1 year')
  ) as p(id, ini, fim, ini_ant, fim_ant)
), resumo as (
  select jsonb_object_agg(p.id, jsonb_build_object(
    'total',      coalesce((select sum(total) from base where t >= p.ini and t <= p.fim), 0),
    'lucro',      coalesce((select sum(total - custo) from base where t >= p.ini and t <= p.fim), 0),
    'vendas',     (select count(*) from base where t >= p.ini and t <= p.fim),
    'anterior',   coalesce((select sum(total) from base where t >= p.ini_ant and t <= p.fim_ant), 0)
  )) as j
  from periodos p
), meses as (
  select jsonb_agg(jsonb_build_object(
    'mes', to_char(m, 'YYYY-MM'),
    'total', coalesce(x.total, 0), 'lucro', coalesce(x.lucro, 0), 'vendas', coalesce(x.vendas, 0)
  ) order by m) as j
  from lim, generate_series(date_trunc('month', lim.n) - interval '23 months', date_trunc('month', lim.n), interval '1 month') m
  left join (
    select date_trunc('month', t) as mm, sum(total) as total, sum(total - custo) as lucro, count(*) as vendas
    from base group by 1
  ) x on x.mm = m
), semana as (
  -- últimas 52 semanas fechadas (segunda a domingo)
  select jsonb_build_object(
    'semanas', (select count(distinct date_trunc('week', t)) from base, lim
                where t >= date_trunc('week', lim.n) - interval '52 weeks' and t < date_trunc('week', lim.n)),
    'dias', coalesce(jsonb_agg(jsonb_build_object('dia', d.dia, 'total', d.total, 'vendas', d.vendas) order by d.dia), '[]')
  ) as j
  from (
    select extract(isodow from t)::int as dia, sum(total) as total, count(*) as vendas
    from base, lim
    where t >= date_trunc('week', lim.n) - interval '52 weeks' and t < date_trunc('week', lim.n)
    group by 1
  ) d
), horas as (
  -- últimos 180 dias, só vendas com hora de verdade
  select coalesce(jsonb_agg(jsonb_build_object('dia', h.dia, 'hora', h.hora, 'total', h.total, 'vendas', h.vendas)), '[]') as j
  from (
    select extract(isodow from t)::int as dia, extract(hour from t)::int as hora, sum(total) as total, count(*) as vendas
    from base, lim
    where t >= lim.n - interval '180 days' and canal <> 'historico'
    group by 1, 2
  ) h
), temporadas as (
  -- produtos por trimestre (jan–mar, abr–jun, jul–set, out–dez), últimos 24 meses
  select coalesce(jsonb_agg(jsonb_build_object('tri', q.tri, 'nome', q.nome, 'qtd', q.qtd, 'total', q.total)), '[]') as j
  from (
    select extract(quarter from b.t)::int as tri, min(i.nome) as nome, sum(i.quantidade) as qtd,
           sum(i.quantidade * i.preco_unit) as total
    from base b, lim, venda_itens i
    where i.venda_id = b.id and b.t >= date_trunc('month', lim.n) - interval '23 months'
    group by 1, coalesce(i.produto_id::text, lower(trim(i.nome)))
  ) q
)
select jsonb_build_object(
  'agora', (select to_char(n, 'YYYY-MM-DD"T"HH24:MI:SS') from agora),
  'primeira', (select to_char(min(t), 'YYYY-MM-DD') from base),
  'resumo', (select j from resumo),
  'meses', (select j from meses),
  'semana', (select j from semana),
  'horas', (select j from horas),
  'temporadas', (select j from temporadas)
)
$$;

revoke all on function public.relatorio_vendas() from public, anon;
grant execute on function public.relatorio_vendas() to authenticated;


-- >>>>>>>>>> stripe.sql <<<<<<<<<<

-- =====================================================================
-- LuvyMetrics — assinatura pela Stripe (8º SQL, rode depois dos outros)
-- Compra na Stripe → webhook → conta criada + e-mail para a cliente criar a senha.
-- Pode rodar de novo sem quebrar.
-- =====================================================================

-- ids da Stripe na assinatura da loja
alter table public.assinaturas add column if not exists stripe_cliente text;
alter table public.assinaturas add column if not exists stripe_assinatura text;
create index if not exists assinaturas_stripe_cliente on public.assinaturas (stripe_cliente);

-- compras feitas na Stripe, por e-mail. Serve para quem pagou ANTES de criar a loja:
-- quando a loja nasce, o plano pago já entra no lugar do teste.
create table if not exists public.compras (
  email             text primary key check (email = lower(email)),
  plano             text not null check (plano in ('starter','pro','business')),
  status            text not null check (status in ('ativo','atrasado','cancelado')),
  pago_ate          timestamptz,
  stripe_cliente    text,
  stripe_assinatura text,
  criado_em         timestamptz not null default now(),
  atualizado_em     timestamptz not null default now()
);
create index if not exists compras_stripe_cliente on public.compras (stripe_cliente);

-- avisos da Stripe já processados (a Stripe pode mandar o mesmo aviso mais de uma vez)
create table if not exists public.stripe_eventos (
  id        text primary key,
  tipo      text not null,
  criado_em timestamptz not null default now()
);

-- só o servidor (service role) mexe nessas tabelas
alter table public.compras enable row level security;
alter table public.stripe_eventos enable row level security;
revoke all on public.compras, public.stripe_eventos from anon, authenticated;

-- toda loja nova nasce com 7 dias de teste do Pro... a menos que a dona já tenha comprado na Stripe
create or replace function public.criar_assinatura_teste() returns trigger
language plpgsql security definer set search_path = public as $$
declare c record;
begin
  insert into public.assinaturas (loja_id) values (new.id) on conflict do nothing;
  select co.* into c from public.compras co join auth.users u on lower(u.email) = co.email where u.id = new.dono;
  if found then
    update public.assinaturas set plano = c.plano, status = c.status, pago_ate = c.pago_ate,
      stripe_cliente = c.stripe_cliente, stripe_assinatura = c.stripe_assinatura, atualizado_em = now()
    where loja_id = new.id;
  end if;
  return new;
end $$;
revoke all on function public.criar_assinatura_teste() from public, anon, authenticated;

-- loja de quem tem esse e-mail (usado pelo webhook, só service role)
create or replace function public.loja_por_email(p_email text) returns uuid
language sql stable security definer set search_path = public as $$
  select l.id from public.lojas l join auth.users u on u.id = l.dono where lower(u.email) = lower(p_email) limit 1
$$;
revoke execute on function public.loja_por_email(text) from public, anon, authenticated;
grant execute on function public.loja_por_email(text) to service_role;


-- >>>>>>>>>> fiado.sql <<<<<<<<<<

-- =====================================================================
-- LuvyMetrics v2 — FIADO (venda a prazo com parcelas)
-- Rode DEPOIS de schema.sql e entrada.sql. Pode rodar de novo sem quebrar.
-- Só acrescenta: nenhuma venda, produto ou caixa existente é alterado.
-- =====================================================================

alter table public.vendas drop constraint if exists vendas_forma_pagamento_check;
alter table public.vendas add constraint vendas_forma_pagamento_check
  check (forma_pagamento in ('dinheiro','pix','debito','credito','outro','fiado'));

alter table public.vendas add column if not exists cliente_nome     text check (char_length(cliente_nome) <= 80);
alter table public.vendas add column if not exists cliente_whatsapp text check (cliente_whatsapp ~ '^[0-9]{10,11}$');

-- numero 0 = entrada (já nasce paga); 1..n = parcelas
create table if not exists public.parcelas (
  id          uuid primary key default gen_random_uuid(),
  loja_id     uuid not null references public.lojas(id) on delete cascade,
  venda_id    uuid not null references public.vendas(id) on delete cascade,
  numero      int not null check (numero >= 0),
  de          int not null check (de between 1 and 24),
  valor       numeric(12,2) not null check (valor > 0),
  vence_em    date not null,
  pago_em     timestamptz,
  forma_paga  text check (forma_paga in ('dinheiro','pix','debito','credito','outro')),
  caixa_id    uuid references public.caixas(id) on delete set null,  -- caixa em que o dinheiro entrou
  criado_em   timestamptz not null default now(),
  constraint parcelas_pago_chk check ((pago_em is null) = (forma_paga is null))
);
create index if not exists parcelas_abertas_idx on public.parcelas (loja_id, vence_em) where pago_em is null;
create index if not exists parcelas_venda_idx on public.parcelas (venda_id);
create index if not exists parcelas_caixa_idx on public.parcelas (caixa_id) where caixa_id is not null;

alter table public.parcelas enable row level security;
revoke all on public.parcelas from anon;
grant select, insert, update on public.parcelas to authenticated;
drop policy if exists parcelas_ler on public.parcelas;
drop policy if exists parcelas_criar on public.parcelas;
drop policy if exists parcelas_editar on public.parcelas;
create policy parcelas_ler on public.parcelas for select using (loja_id = public.minha_loja());
create policy parcelas_criar on public.parcelas for insert with check (
  public.pode_editar(loja_id) and exists (select 1 from public.vendas v where v.id = venda_id and v.loja_id = parcelas.loja_id));
create policy parcelas_editar on public.parcelas for update using (public.pode_editar(loja_id)) with check (
  public.pode_editar(loja_id) and exists (select 1 from public.vendas v where v.id = venda_id and v.loja_id = parcelas.loja_id));

-- venda fiado: registra a venda (baixa o estoque) e cria a entrada e as parcelas, tudo ou nada
-- p_parcelas = [{"vence": "AAAA-MM-DD", "valor": 50.00}]
create or replace function public.registrar_venda_fiado(
  p_itens jsonb, p_desconto numeric, p_canal text, p_cliente text, p_whatsapp text,
  p_entrada numeric, p_forma_entrada text, p_parcelas jsonb
) returns uuid
language plpgsql security invoker set search_path = public as $$
declare
  v_loja uuid := public.minha_loja();
  v_venda uuid;
  v_caixa uuid;
  v_total numeric;
  v_soma numeric;
  v_n int := jsonb_array_length(coalesce(p_parcelas, '[]'));
  v_entrada numeric := round(coalesce(p_entrada, 0), 2);
begin
  if nullif(trim(p_cliente), '') is null then raise exception 'FIADO_SEM_CLIENTE'; end if;
  if v_n < 1 or v_n > 24 or v_entrada < 0 then raise exception 'PARCELAS_INVALIDAS'; end if;

  v_venda := public.registrar_venda(p_itens, 'fiado', p_desconto, p_canal);
  update public.vendas set cliente_nome = left(trim(p_cliente), 80), cliente_whatsapp = nullif(p_whatsapp, '')
   where id = v_venda returning total, caixa_id into v_total, v_caixa;

  select sum(round((x->>'valor')::numeric, 2)) into v_soma from jsonb_array_elements(p_parcelas) x;
  if v_soma + v_entrada <> v_total then raise exception 'PARCELAS_NAO_FECHAM'; end if;

  if v_entrada > 0 then
    insert into public.parcelas (loja_id, venda_id, numero, de, valor, vence_em, pago_em, forma_paga, caixa_id)
    values (v_loja, v_venda, 0, v_n, v_entrada, (now() at time zone 'America/Sao_Paulo')::date, now(), p_forma_entrada, v_caixa);
  end if;
  insert into public.parcelas (loja_id, venda_id, numero, de, valor, vence_em)
  select v_loja, v_venda, o, v_n, round((x->>'valor')::numeric, 2), (x->>'vence')::date
    from jsonb_array_elements(p_parcelas) with ordinality as t(x, o);
  return v_venda;
end $$;

-- receber uma parcela. Valor menor que a parcela: o que faltou continua em aberto, com o mesmo vencimento.
create or replace function public.receber_parcela(p_parcela uuid, p_valor numeric, p_forma text) returns void
language plpgsql security invoker set search_path = public as $$
declare
  v_loja uuid := public.minha_loja();
  v_caixa uuid;
  v_valor numeric := round(p_valor, 2);
  p public.parcelas;
begin
  if v_loja is null or not public.pode_editar(v_loja) then raise exception 'SEM_ACESSO'; end if;
  select x.* into p from public.parcelas x join public.vendas v on v.id = x.venda_id
   where x.id = p_parcela and x.loja_id = v_loja and x.pago_em is null and v.status = 'concluida'
   for update of x;
  if not found then raise exception 'PARCELA_NAO_ENCONTRADA'; end if;
  if v_valor is null or v_valor <= 0 or v_valor > p.valor then raise exception 'VALOR_INVALIDO'; end if;

  select id into v_caixa from public.caixas where loja_id = v_loja and status = 'aberto';
  update public.parcelas set valor = v_valor, pago_em = now(), forma_paga = p_forma, caixa_id = v_caixa where id = p.id;
  if v_valor < p.valor then
    insert into public.parcelas (loja_id, venda_id, numero, de, valor, vence_em)
    values (v_loja, p.venda_id, p.numero, p.de, p.valor - v_valor, p.vence_em);
  end if;
end $$;

-- marcou como paga sem querer: volta a ficar em aberto (não vale para dinheiro de caixa já fechado)
create or replace function public.desfazer_recebimento(p_parcela uuid) returns void
language plpgsql security invoker set search_path = public as $$
declare v_loja uuid := public.minha_loja();
begin
  if v_loja is null or not public.pode_editar(v_loja) then raise exception 'SEM_ACESSO'; end if;
  update public.parcelas x set pago_em = null, forma_paga = null, caixa_id = null
   where x.id = p_parcela and x.loja_id = v_loja and x.pago_em is not null and x.numero > 0
     and not exists (select 1 from public.caixas c where c.id = x.caixa_id and c.status = 'fechado');
  if not found then raise exception 'RECEBIMENTO_FECHADO'; end if;
end $$;

revoke execute on function public.registrar_venda_fiado(jsonb, numeric, text, text, text, numeric, text, jsonb),
  public.receber_parcela(uuid, numeric, text), public.desfazer_recebimento(uuid) from public, anon;
grant execute on function public.registrar_venda_fiado(jsonb, numeric, text, text, text, numeric, text, jsonb),
  public.receber_parcela(uuid, numeric, text), public.desfazer_recebimento(uuid) to authenticated;

-- ============================================================
-- Palavras de busca: o dono escreve, a cliente não vê na vitrine, mas a busca encontra.
-- Pode rodar mais de uma vez.
-- ============================================================
alter table public.produtos add column if not exists palavras text check (char_length(palavras) <= 300);

-- a vitrine passa a receber as palavras para poder buscar
do $do$
declare f text := pg_get_functiondef('public.vitrine_publica(text)'::regprocedure);
begin
  if position('p.palavras' in f) > 0 then return; end if;
  if position('''descricao'', p.descricao,' in f) = 0 then raise exception 'VITRINE_DIFERENTE_DO_ESPERADO'; end if;
  execute replace(f, '''descricao'', p.descricao,', '''descricao'', p.descricao, ''palavras'', p.palavras,');
end $do$;

notify pgrst, 'reload schema';

-- ============================================================
-- Ramo da loja: categorias, exemplos e textos seguem o ramo. Lojas que já existem ficam em moda íntima.
-- Pode rodar mais de uma vez.
-- ============================================================
alter table public.lojas add column if not exists ramo text not null default 'intima'
  check (ramo in ('intima', 'semijoias', 'maquiagem', 'moda', 'outro'));

-- a vitrine passa a informar o ramo
do $do$
declare f text := pg_get_functiondef('public.vitrine_publica(text)'::regprocedure);
begin
  if position('l.ramo' in f) > 0 then return; end if;
  if position('''uf'', l.uf,' in f) = 0 then raise exception 'VITRINE_DIFERENTE_DO_ESPERADO'; end if;
  execute replace(f, '''uf'', l.uf,', '''uf'', l.uf, ''ramo'', l.ramo,');
end $do$;

notify pgrst, 'reload schema';

-- ============================================================
-- Tamanho e cor no mesmo produto. Cada combinação é uma linha de produtos, ligada às outras por "grupo".
-- Produto sem tamanho e cor continua igual (colunas vazias). Pode rodar mais de uma vez.
-- ============================================================
alter table public.produtos add column if not exists grupo uuid;
alter table public.produtos add column if not exists grupo_nome text check (char_length(grupo_nome) <= 160);
alter table public.produtos add column if not exists cor text check (char_length(cor) <= 40);
alter table public.produtos add column if not exists tamanho text check (char_length(tamanho) <= 20);

-- a mesma cor e tamanho não entra duas vezes no mesmo produto
create unique index if not exists produtos_variacao_uq
  on public.produtos (loja_id, grupo, lower(coalesce(cor, '')), lower(coalesce(tamanho, '')))
  where grupo is not null and ativo;

-- a vitrine passa a receber o grupo, a cor e o tamanho
do $do$
declare f text := pg_get_functiondef('public.vitrine_publica(text)'::regprocedure);
begin
  if position('p.grupo' in f) > 0 then return; end if;
  if position('''palavras'', p.palavras,' in f) = 0 then raise exception 'VITRINE_DIFERENTE_DO_ESPERADO'; end if;
  execute replace(f, '''palavras'', p.palavras,', '''palavras'', p.palavras, ''grupo'', p.grupo, ''base'', p.grupo_nome, ''cor'', p.cor, ''tamanho'', p.tamanho,');
end $do$;

notify pgrst, 'reload schema';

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


-- >>>>>>>>>> equipe.sql <<<<<<<<<<

-- =====================================================================
-- LuvyMetrics v2 — EQUIPE (acesso de vendedora e comissão por venda)
-- Rode DEPOIS de condicional.sql. Pode rodar de novo sem quebrar.
-- Só acrescenta: minha_loja() e pode_editar() continuam sendo só da dona.
-- A vendedora NÃO lê nenhuma tabela: tudo passa pelas funções equipe_*, que nunca devolvem custo, lucro nem venda de outra pessoa.
-- =====================================================================

create table if not exists public.equipe (
  id            uuid primary key default gen_random_uuid(),
  loja_id       uuid not null references public.lojas(id) on delete cascade,
  nome          text not null check (char_length(trim(nome)) between 2 and 60),
  comissao      numeric(5,2) not null default 0 check (comissao between 0 and 100),
  desconto_max  numeric(5,2) not null default 0 check (desconto_max between 0 and 100),
  ativo         boolean not null default true,
  usuario       uuid references auth.users(id) on delete set null,
  convite       uuid unique,
  convite_ate   timestamptz,
  criado_em     timestamptz not null default now()
);
create index if not exists equipe_loja_idx on public.equipe (loja_id);
-- uma conta entra em uma loja por vez
create unique index if not exists equipe_usuario_uq on public.equipe (usuario) where usuario is not null;

alter table public.vendas add column if not exists vendedor_id uuid references public.equipe(id) on delete set null;
alter table public.vendas add column if not exists comissao_pct numeric(5,2) not null default 0;
create index if not exists vendas_vendedor_idx on public.vendas (vendedor_id, criado_em desc) where vendedor_id is not null;

alter table public.equipe enable row level security;
revoke all on public.equipe from anon, authenticated;
-- a dona cadastra e muda só estes campos; conta ligada, convite e situação mudam pelas funções
grant select on public.equipe to authenticated;
grant insert (loja_id, nome, comissao, desconto_max) on public.equipe to authenticated;
grant update (nome, comissao, desconto_max) on public.equipe to authenticated;
drop policy if exists equipe_ler on public.equipe;
drop policy if exists equipe_criar on public.equipe;
drop policy if exists equipe_editar on public.equipe;
create policy equipe_ler    on public.equipe for select using (loja_id = public.minha_loja());
create policy equipe_criar  on public.equipe for insert with check (public.pode_editar(loja_id));
create policy equipe_editar on public.equipe for update using (public.pode_editar(loja_id)) with check (public.pode_editar(loja_id));

-- a loja pode ter equipe? (Starter, Pro e Business, em dia)
create or replace function public.equipe_liberada(p_loja uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from public.assinaturas a
    where a.loja_id = p_loja and a.plano in ('starter','pro','business')
      and ((a.status = 'teste' and a.teste_ate > now()) or a.status = 'ativo'
           or (a.status = 'atrasado' and coalesce(a.pago_ate, now()) + interval '3 days' > now()))
  )
$$;

-- ---------- lado da dona ----------
create or replace function public.equipe_gerar_convite(p_membro uuid) returns uuid
language plpgsql security definer set search_path = public as $$
declare v_loja uuid := public.minha_loja(); v uuid := gen_random_uuid();
begin
  if v_loja is null or not public.equipe_liberada(v_loja) then raise exception 'SEM_ACESSO'; end if;
  update public.equipe set convite = v, convite_ate = now() + interval '7 days'
   where id = p_membro and loja_id = v_loja and ativo and usuario is null;
  if not found then raise exception 'MEMBRO_INVALIDO'; end if;
  return v;
end $$;

-- desligar tira o acesso na hora; as vendas e a comissão dela continuam no histórico
create or replace function public.equipe_situacao(p_membro uuid, p_ativo boolean) returns void
language plpgsql security definer set search_path = public as $$
declare v_loja uuid := public.minha_loja();
begin
  if v_loja is null then raise exception 'SEM_ACESSO'; end if;
  update public.equipe set ativo = p_ativo, convite = null, convite_ate = null,
         usuario = case when p_ativo then usuario else null end
   where id = p_membro and loja_id = v_loja;
  if not found then raise exception 'MEMBRO_INVALIDO'; end if;
end $$;

-- diz quem fez a venda (vazio = ninguém). A porcentagem fica gravada na venda: mudar depois não mexe no passado.
create or replace function public.atribuir_vendedora(p_venda uuid, p_membro uuid) returns void
language plpgsql security invoker set search_path = public as $$
declare v_loja uuid := public.minha_loja(); v_pct numeric := 0;
begin
  if v_loja is null or not public.pode_editar(v_loja) then raise exception 'SEM_ACESSO'; end if;
  if p_membro is not null then
    select comissao into v_pct from public.equipe where id = p_membro and loja_id = v_loja and ativo;
    if not found then raise exception 'MEMBRO_INVALIDO'; end if;
  end if;
  update public.vendas set vendedor_id = p_membro, comissao_pct = v_pct
   where loja_id = v_loja and canal <> 'historico' and (id = p_venda or troca_de = p_venda);
  if not found then raise exception 'VENDA_NAO_ENCONTRADA'; end if;
end $$;

-- a troca segue com a vendedora da venda antiga: o que voltou desconta da comissão dela
create or replace function public.troca_vendedora() returns trigger
language plpgsql security invoker set search_path = public as $$
begin
  select vendedor_id, comissao_pct into new.vendedor_id, new.comissao_pct from public.vendas where id = new.troca_de;
  new.comissao_pct := coalesce(new.comissao_pct, 0);
  return new;
end $$;
drop trigger if exists vendas_troca_vendedora on public.vendas;
create trigger vendas_troca_vendedora before update of troca_de on public.vendas
  for each row when (new.troca_de is not null and old.troca_de is null) execute function public.troca_vendedora();

-- fechamento do mês por vendedora (só a dona)
create or replace function public.comissoes_do_mes(p_mes date) returns table (vendedor_id uuid, vendas bigint, total numeric, comissao numeric)
language sql stable security invoker set search_path = public as $$
  select v.vendedor_id, count(*) filter (where v.troca_de is null), sum(v.total), sum(round(v.total * v.comissao_pct / 100, 2))
    from public.vendas v
   where v.loja_id = public.minha_loja() and v.vendedor_id is not null and v.status = 'concluida'
     and v.criado_em >= (date_trunc('month', p_mes::timestamp) at time zone 'America/Sao_Paulo')
     and v.criado_em <  ((date_trunc('month', p_mes::timestamp) + interval '1 month') at time zone 'America/Sao_Paulo')
   group by v.vendedor_id
$$;

-- ---------- convite ----------
create or replace function public.equipe_convite(p_token uuid) returns jsonb
language sql stable security definer set search_path = public as $$
  select jsonb_build_object('loja', l.nome, 'nome', e.nome)
    from public.equipe e join public.lojas l on l.id = e.loja_id
   where e.convite = p_token and e.convite_ate > now() and e.ativo and e.usuario is null
$$;

create or replace function public.equipe_aceitar(p_token uuid) returns void
language plpgsql security definer set search_path = public as $$
declare v_eu uuid := auth.uid();
begin
  if v_eu is null then raise exception 'SEM_LOGIN'; end if;
  if exists (select 1 from public.lojas where dono = v_eu) then raise exception 'CONVITE_TEM_LOJA'; end if;
  if exists (select 1 from public.equipe where usuario = v_eu) then raise exception 'CONVITE_OUTRA_LOJA'; end if;
  update public.equipe set usuario = v_eu, convite = null, convite_ate = null
   where convite = p_token and convite_ate > now() and ativo and usuario is null;
  if not found then raise exception 'CONVITE_VENCIDO'; end if;
end $$;

-- ---------- lado da vendedora ----------
-- quem sou eu na equipe (null = não sou de nenhuma). 'liberada' falso = plano da loja parado.
create or replace function public.equipe_eu() returns jsonb
language sql stable security definer set search_path = public as $$
  select jsonb_build_object('id', e.id, 'nome', e.nome, 'comissao', e.comissao, 'desconto_max', e.desconto_max, 'liberada', public.equipe_liberada(l.id),
         'loja', jsonb_build_object('nome', l.nome, 'cidade', l.cidade, 'uf', l.uf, 'whatsapp', l.whatsapp))
    from public.equipe e join public.lojas l on l.id = e.loja_id
   where e.usuario = auth.uid() and e.ativo
$$;

-- vendedora com acesso valendo agora, ou erro (uso interno)
create or replace function public.equipe_exigir() returns public.equipe
language plpgsql stable security definer set search_path = public as $$
declare e public.equipe;
begin
  select * into e from public.equipe where usuario = auth.uid() and ativo;
  if not found or not public.equipe_liberada(e.loja_id) then raise exception 'EQUIPE_SEM_ACESSO'; end if;
  return e;
end $$;

create or replace function public.equipe_produtos() returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare e public.equipe := public.equipe_exigir();
begin
  return coalesce((select jsonb_agg(jsonb_build_object('id', p.id, 'nome', p.nome, 'preco', p.preco, 'quantidade', p.quantidade,
           'codigo_barras', p.codigo_barras, 'categoria', p.categoria, 'palavras', p.palavras) order by p.nome)
         from (select * from public.produtos where loja_id = e.loja_id and ativo order by nome limit 5000) p), '[]');
end $$;

-- venda da vendedora: o preço é sempre o do cadastro e o desconto respeita o limite que a dona deu
create or replace function public.equipe_vender(p_itens jsonb, p_forma text, p_desconto numeric, p_canal text) returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  e public.equipe := public.equipe_exigir();
  v_venda uuid; v_numero bigint; v_sub numeric := 0; v_custo numeric := 0; v_desc numeric;
  it record; p record;
begin
  if p_forma is null or p_forma not in ('pix','dinheiro','debito','credito','outro') then raise exception 'FORMA_INVALIDA'; end if;
  if p_canal is null or p_canal not in ('balcao','whatsapp','instagram') then raise exception 'CANAL_INVALIDO'; end if;
  if jsonb_typeof(p_itens) is distinct from 'array' or jsonb_array_length(p_itens) = 0 then raise exception 'VENDA_VAZIA'; end if;
  if jsonb_array_length(p_itens) > 200 then raise exception 'QUANTIDADE_INVALIDA'; end if;

  insert into public.vendas (loja_id, caixa_id, canal, forma_pagamento, subtotal, desconto, total, vendedor_id, comissao_pct)
  values (e.loja_id, (select id from public.caixas where loja_id = e.loja_id and status = 'aberto'), p_canal, p_forma, 0, 0, 0, e.id, e.comissao)
  returning id, numero into v_venda, v_numero;

  for it in select (x->>'produto_id')::uuid as produto, sum((x->>'quantidade')::int)::int as q, bool_and(coalesce((x->>'quantidade')::int, 0) > 0) as ok
              from jsonb_array_elements(p_itens) x group by 1 order by 1 loop
    if not it.ok then raise exception 'QUANTIDADE_INVALIDA'; end if;
    select * into p from public.produtos where id = it.produto and loja_id = e.loja_id and ativo for update;
    if not found then raise exception 'PRODUTO_NAO_ENCONTRADO'; end if;
    if p.quantidade < it.q then raise exception 'ESTOQUE_INSUFICIENTE:%', p.nome; end if;
    update public.produtos set quantidade = quantidade - it.q, atualizado_em = now() where id = p.id;
    insert into public.venda_itens (venda_id, produto_id, nome, quantidade, preco_unit, custo_unit) values (v_venda, p.id, p.nome, it.q, p.preco, p.custo);
    insert into public.movimentos (loja_id, produto_id, tipo, quantidade, venda_id, motivo) values (e.loja_id, p.id, 'venda', -it.q, v_venda, 'Venda');
    v_sub := v_sub + it.q * p.preco;
    v_custo := v_custo + it.q * p.custo;
  end loop;

  v_desc := round(greatest(coalesce(p_desconto, 0), 0), 2);
  if v_desc > round(v_sub * e.desconto_max / 100, 2) then raise exception 'DESCONTO_ACIMA:%', e.desconto_max; end if;
  update public.vendas set subtotal = v_sub, desconto = v_desc, total = v_sub - v_desc, custo_total = v_custo where id = v_venda;
  return jsonb_build_object('id', v_venda, 'numero', v_numero, 'total', v_sub - v_desc);
end $$;

create or replace function public.equipe_minhas_vendas(p_mes date) returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare e public.equipe := public.equipe_exigir();
begin
  return coalesce((select jsonb_agg(jsonb_build_object('id', v.id, 'numero', v.numero, 'criado_em', v.criado_em, 'total', v.total, 'forma', v.forma_pagamento,
           'cancelada', v.status = 'cancelada', 'troca', v.troca_de is not null, 'comissao', round(v.total * v.comissao_pct / 100, 2)) order by v.criado_em desc)
         from public.vendas v where v.loja_id = e.loja_id and v.vendedor_id = e.id
          and v.criado_em >= (date_trunc('month', p_mes::timestamp) at time zone 'America/Sao_Paulo')
          and v.criado_em <  ((date_trunc('month', p_mes::timestamp) + interval '1 month') at time zone 'America/Sao_Paulo')), '[]');
end $$;

create or replace function public.equipe_recibo(p_venda uuid) returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare e public.equipe := public.equipe_exigir();
begin
  return (select jsonb_build_object('numero', v.numero, 'criado_em', v.criado_em, 'cancelada', v.status = 'cancelada', 'subtotal', v.subtotal,
            'desconto', v.desconto, 'credito', v.credito_troca, 'total', v.total, 'forma', v.forma_pagamento,
            'itens', (select coalesce(jsonb_agg(jsonb_build_object('nome', i.nome, 'quantidade', i.quantidade, 'preco_unit', i.preco_unit) order by i.id), '[]') from public.venda_itens i where i.venda_id = v.id))
          from public.vendas v where v.id = p_venda and v.loja_id = e.loja_id and v.vendedor_id = e.id);
end $$;

-- permissões
revoke execute on function public.equipe_liberada(uuid), public.equipe_exigir(), public.troca_vendedora() from public, anon, authenticated;
revoke execute on function public.equipe_gerar_convite(uuid), public.equipe_situacao(uuid, boolean), public.atribuir_vendedora(uuid, uuid), public.comissoes_do_mes(date),
  public.equipe_convite(uuid), public.equipe_aceitar(uuid), public.equipe_eu(), public.equipe_produtos(), public.equipe_vender(jsonb, text, numeric, text),
  public.equipe_minhas_vendas(date), public.equipe_recibo(uuid) from public, anon;
grant execute on function public.equipe_gerar_convite(uuid), public.equipe_situacao(uuid, boolean), public.atribuir_vendedora(uuid, uuid), public.comissoes_do_mes(date),
  public.equipe_convite(uuid), public.equipe_aceitar(uuid), public.equipe_eu(), public.equipe_produtos(), public.equipe_vender(jsonb, text, numeric, text),
  public.equipe_minhas_vendas(date), public.equipe_recibo(uuid) to authenticated;
grant execute on function public.equipe_convite(uuid) to anon;

notify pgrst, 'reload schema';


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
