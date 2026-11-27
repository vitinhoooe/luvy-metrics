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
