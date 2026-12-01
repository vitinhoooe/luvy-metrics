-- =====================================================================
-- LuvyMetrics — rastreio da prospecção (cliques no link de cada loja e cadastros)
-- Link: luvymetrics.com.br/r/<codigo>. A Torre (CRM local) lê estes eventos com a chave de serviço.
-- Pode rodar de novo sem quebrar.
-- =====================================================================
create table if not exists public.prospeccao_eventos (
  id        bigint generated always as identity primary key,
  codigo    text not null check (codigo ~ '^[a-z0-9-]{2,40}$'),
  tipo      text not null check (tipo in ('clique', 'cadastro')),
  loja_id   uuid references public.lojas(id) on delete set null,
  criado_em timestamptz not null default now()
);
create index if not exists prospeccao_eventos_codigo on public.prospeccao_eventos (codigo);

-- só a chave de serviço (site e Torre) lê e grava: sem políticas para anon/authenticated
alter table public.prospeccao_eventos enable row level security;
revoke all on public.prospeccao_eventos from anon, authenticated;
