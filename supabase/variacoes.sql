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
