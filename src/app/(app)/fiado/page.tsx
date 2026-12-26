import { notFound } from 'next/navigation'
import type { Metadata } from 'next'
import { exigirLoja } from '@/lib/sessao'
import { FIADO_LIGADO } from '@/lib/constantes'
import { hojeBr, type ParcelaCliente } from '@/lib/fiado'
import { Fiado } from './Fiado'

export const metadata: Metadata = { title: 'Fiado' }

type Linha = Omit<ParcelaCliente, 'cliente' | 'whatsapp' | 'venda_numero'> & { vendas: { numero: number; cliente_nome: string | null; cliente_whatsapp: string | null } }
const CAMPOS = 'id, venda_id, numero, de, valor, vence_em, pago_em, forma_paga, vendas!inner(numero, cliente_nome, cliente_whatsapp, status)'
const linhas = (d: unknown) => ((d ?? []) as Linha[]).map(({ vendas: v, ...p }): ParcelaCliente => ({ ...p, valor: Number(p.valor), venda_numero: v.numero, cliente: v.cliente_nome ?? 'Cliente', whatsapp: v.cliente_whatsapp }))

export default async function PaginaFiado() {
  if (!FIADO_LIGADO) notFound()
  const { supabase, loja, podeEditar } = await exigirLoja()
  const [{ data: abertas, error }, { data: pagas }] = await Promise.all([
    supabase.from('parcelas').select(CAMPOS).is('pago_em', null).eq('vendas.status', 'concluida').order('vence_em').order('numero').limit(1000),
    supabase.from('parcelas').select(CAMPOS).not('pago_em', 'is', null).eq('vendas.status', 'concluida').order('pago_em', { ascending: false }).limit(50),
  ])
  return (
    <>
      <div className="lv-top"><div><h1>Fiado</h1><p>Quem comprou para pagar depois, quando vence e o que está atrasado.</p></div></div>
      {error
        ? <p className="lv-msg erro" role="alert">Não deu para carregar o fiado agora. Atualize a página.</p>
        : <Fiado abertas={linhas(abertas)} pagas={linhas(pagas)} hoje={hojeBr()} loja={loja.nome} podeEditar={podeEditar} />}
    </>
  )
}
