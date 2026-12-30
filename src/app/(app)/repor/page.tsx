import type { Metadata } from 'next'
import { exigirLoja } from '@/lib/sessao'
import { hojeBr, type ItemValidade } from '@/lib/validade'
import { Giro, type ItemGiro } from './Giro'

export const metadata: Metadata = { title: 'O que repor' }

export default async function Repor({ searchParams }: { searchParams: Promise<{ v?: string; d?: string }> }) {
  const { supabase, podeEditar } = await exigirLoja()
  const { v, d } = await searchParams
  const [{ data }, { data: lotes }] = await Promise.all([
    supabase.rpc('giro_estoque', { p_dias: 30, p_cobertura: 30 }),
    supabase.from('validades').select('id, produto_id, vence_em, quantidade, produtos!inner(nome, categoria, custo, preco, preco_promocional, ativo)').eq('produtos.ativo', true).order('vence_em').limit(2000),
  ])
  const validades: ItemValidade[] = (lotes ?? []).map((l) => {
    const p = (Array.isArray(l.produtos) ? l.produtos[0] : l.produtos) as { nome: string; categoria: string | null; custo: number; preco: number; preco_promocional: number | null }
    return { id: l.id, produto_id: l.produto_id, vence_em: l.vence_em, quantidade: l.quantidade, nome: p.nome, categoria: p.categoria, custo: Number(p.custo), preco: Number(p.preco), preco_promocional: p.preco_promocional === null ? null : Number(p.preco_promocional) }
  })
  const itens = ((data ?? []) as ItemGiro[]).map((i) => ({ ...i, custo: Number(i.custo), preco: Number(i.preco), valor_parado: Number(i.valor_parado), por_dia: Number(i.por_dia) }))
  const dias = [30, 60, 90].includes(Number(d)) ? Number(d) : 60
  return (
    <>
      <div className="lv-top">
        <div>
          <h1>Estoque inteligente</h1>
          <p>O que repor antes de acabar, o dinheiro parado na prateleira e o que está perto de vencer.</p>
        </div>
      </div>
      <Giro itens={itens} validades={validades} hoje={hojeBr()} vista={v === 'parado' || v === 'validade' ? v : 'repor'} diasParado={dias} podeEditar={podeEditar} base="/repor" />
    </>
  )
}
