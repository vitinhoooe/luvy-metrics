-- Plano Revendedora (R$ 67/mês): vitrine com Pix, estoque e clientes, até 200 produtos, sem atendente IA.
-- Rodar uma vez no SQL Editor do projeto de produção (luvymetrics-prod). Pode rodar de novo sem problema.

alter table public.assinaturas drop constraint if exists assinaturas_plano_check;
alter table public.assinaturas add constraint assinaturas_plano_check
  check (plano in ('revendedora','starter','pro','business'));

alter table public.compras drop constraint if exists compras_plano_check;
alter table public.compras add constraint compras_plano_check
  check (plano in ('revendedora','starter','pro','business'));

-- a vitrine também fica liberada para a Revendedora (a atendente continua só no Pro/Business:
-- o limite de conversas dela é 0 em iniciar_conversa)
create or replace function public.vitrine_liberada(p_loja uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from public.assinaturas a
    where a.loja_id = p_loja and a.plano in ('revendedora','pro','business')
      and ((a.status = 'teste' and a.teste_ate > now()) or a.status = 'ativo'
           or (a.status = 'atrasado' and coalesce(a.pago_ate, now()) + interval '3 days' > now()))
  )
$$;
