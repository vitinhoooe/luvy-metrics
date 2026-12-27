import Link from 'next/link'
import type { Metadata } from 'next'
import { exigirLoja } from '@/lib/sessao'
import { Etiquetas, type ProdEtiqueta } from './Etiquetas'

export const metadata: Metadata = { title: 'Etiquetas' }

export default async function PaginaEtiquetas({ searchParams }: { searchParams: Promise<{ p?: string }> }) {
  const { supabase, loja, podeEditar } = await exigirLoja()
  const { p } = await searchParams
  const { data } = await supabase.from('produtos').select('id, nome, preco, codigo_barras, quantidade, categoria, palavras').eq('ativo', true).order('nome').limit(5000)
  const produtos = ((data ?? []) as ProdEtiqueta[]).map((x) => ({ ...x, preco: Number(x.preco) }))
  return (
    <>
      <div className="lv-top"><div><h1>Etiquetas</h1><p><Link href="/produtos">← Produtos</Link> · Código de barras e preço para colar na peça. Na venda, é só passar o leitor.</p></div></div>
      <Etiquetas produtos={produtos} loja={loja.nome} podeEditar={podeEditar} inicial={p} />
    </>
  )
}
