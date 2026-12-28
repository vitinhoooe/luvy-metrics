import Link from 'next/link'
import { notFound } from 'next/navigation'
import type { Metadata } from 'next'
import { exigirLoja } from '@/lib/sessao'
import { Troca, type ItemTroca } from './Troca'
import type { ProdPdv } from '../../../vender/Pdv'

export const metadata: Metadata = { title: 'Troca' }

export default async function PaginaTroca({ params }: { params: Promise<{ id: string }> }) {
  const { supabase, podeEditar } = await exigirLoja()
  const { id } = await params
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound()
  const [{ data: v }, { data: itens }, { data: devolvidos }, { data: produtos }] = await Promise.all([
    supabase.from('vendas').select('id, numero, status, canal, forma_pagamento, subtotal, desconto').eq('id', id).maybeSingle(),
    supabase.from('venda_itens').select('id, produto_id, nome, quantidade, preco_unit').eq('venda_id', id).order('id'),
    supabase.from('troca_itens').select('item_id, quantidade, troca:vendas!troca_itens_venda_id_fkey!inner(status)').eq('origem_id', id).eq('troca.status', 'concluida'),
    supabase.from('produtos').select('id, nome, preco, quantidade, codigo_barras, categoria, palavras').eq('ativo', true).order('nome').limit(5000),
  ])
  if (!v || v.status !== 'concluida' || v.canal === 'historico') notFound()
  const pago = Number(v.subtotal) > 0 ? (Number(v.subtotal) - Number(v.desconto)) / Number(v.subtotal) : 0
  const ja = new Map<number, number>()
  ;(devolvidos ?? []).forEach((d) => ja.set(d.item_id, (ja.get(d.item_id) ?? 0) + d.quantidade))
  const lista: ItemTroca[] = (itens ?? []).map((i) => ({ id: i.id, produto_id: i.produto_id, nome: i.nome, pode: i.quantidade - (ja.get(i.id) ?? 0), pago: Number(i.preco_unit) * pago }))
  return (
    <>
      <div className="lv-top"><div><h1>Troca da venda #{v.numero}</h1><p><Link href={`/vendas/${id}`}>← Venda</Link> · O que voltou entra no estoque e vira crédito.</p></div></div>
      <Troca venda={id} itens={lista} fiado={v.forma_pagamento === 'fiado'} podeEditar={podeEditar} produtos={((produtos ?? []) as ProdPdv[]).map((p) => ({ ...p, preco: Number(p.preco) }))} />
    </>
  )
}
