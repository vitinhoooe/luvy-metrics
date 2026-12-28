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
