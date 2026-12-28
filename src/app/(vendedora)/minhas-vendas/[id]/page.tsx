import Link from 'next/link'
import { notFound } from 'next/navigation'
import type { Metadata } from 'next'
import { exigirVendedora } from '@/lib/sessao'
import { nomeForma } from '@/lib/constantes'
import { TOKEN } from '@/lib/equipe'
import { TelaRecibo } from '@/components/Recibo'

export const metadata: Metadata = { title: 'Recibo' }

type Dados = { numero: number; criado_em: string; cancelada: boolean; subtotal: number; desconto: number; credito: number; total: number; forma: string; itens: { nome: string; quantidade: number; preco_unit: number }[] }

export default async function ReciboVendedora({ params }: { params: Promise<{ id: string }> }) {
  const { supabase, eu } = await exigirVendedora()
  const { id } = await params
  if (!eu.liberada) return null
  if (!TOKEN.test(id)) notFound()
  const { data } = await supabase.rpc('equipe_recibo', { p_venda: id })
  if (!data) notFound()
  const v = data as Dados
  return (
    <>
      <div className="lv-top"><div><h1>Recibo da venda #{v.numero}</h1><p><Link href="/minhas-vendas">← Minhas vendas</Link> · <Link href="/balcao">Nova venda</Link></p></div></div>
      <TelaRecibo r={{ loja: eu.loja, numero: v.numero, criado_em: v.criado_em, cancelada: v.cancelada, itens: v.itens, subtotal: v.subtotal, desconto: v.desconto, credito: v.credito, total: v.total, forma: nomeForma(v.forma), cliente: null, whatsapp: null, parcelas: [] }} />
    </>
  )
}
