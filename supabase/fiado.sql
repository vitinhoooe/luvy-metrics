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
