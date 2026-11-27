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
