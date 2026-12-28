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
