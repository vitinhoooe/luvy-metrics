import Link from 'next/link'
import { notFound } from 'next/navigation'
import type { Metadata } from 'next'
import { exigirLoja } from '@/lib/sessao'
import { nomeForma } from '@/lib/constantes'
import { TelaRecibo } from '@/components/Recibo'
import type { Parcela } from '@/lib/fiado'

export const metadata: Metadata = { title: 'Recibo' }

export default async function ReciboVenda({ params }: { params: Promise<{ id: string }> }) {
  const { supabase, loja } = await exigirLoja()
  const { id } = await params
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound()
  const [{ data: v }, { data: itens }, { data: parcelas }] = await Promise.all([
    supabase.from('vendas').select('*').eq('id', id).maybeSingle(),
    supabase.from('venda_itens').select('nome, quantidade, preco_unit').eq('venda_id', id).order('id'),
    supabase.from('parcelas').select('id, numero, de, valor, vence_em, pago_em, forma_paga').eq('venda_id', id).order('numero').order('pago_em', { nullsFirst: false }),
  ])
  if (!v || v.canal === 'historico') notFound()
  return (
    <>
      <div className="lv-top"><div><h1>Recibo da venda #{v.numero}</h1><p><Link href={`/vendas/${id}`}>← Venda</Link> · <Link href="/vender">Nova venda</Link></p></div></div>
      <TelaRecibo r={{
        loja, numero: v.numero, criado_em: v.criado_em, cancelada: v.status === 'cancelada',
        itens: (itens ?? []).map((i) => ({ ...i, preco_unit: Number(i.preco_unit) })),
        subtotal: Number(v.subtotal), desconto: Number(v.desconto), credito: Number(v.credito_troca ?? 0), total: Number(v.total),
        forma: nomeForma(v.forma_pagamento), cliente: v.cliente_nome ?? null, whatsapp: v.cliente_whatsapp ?? null,
        parcelas: ((parcelas ?? []) as Parcela[]).map((p) => ({ ...p, valor: Number(p.valor) })),
      }} />
    </>
  )
}
