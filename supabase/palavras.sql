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
