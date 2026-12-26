import Link from 'next/link'
import { notFound } from 'next/navigation'
import { revalidatePath } from 'next/cache'
import type { Metadata } from 'next'
import { exigirEdicao, exigirLoja } from '@/lib/sessao'
import { brl, dataHora } from '@/lib/formato'
import { nomeForma } from '@/lib/constantes'
import { diaBr, hojeBr, nomeParcela, type Parcela } from '@/lib/fiado'
import { Icone } from '@/components/Icone'

export const metadata: Metadata = { title: 'Venda' }

async function cancelar(fd: FormData) {
  'use server'
  const { supabase } = await exigirEdicao('pdv')
  const id = String(fd.get('id') ?? '')
  await supabase.rpc('cancelar_venda', { p_venda: id })
  revalidatePath(`/vendas/${id}`)
  revalidatePath('/vendas')
  revalidatePath('/painel')
  revalidatePath('/caixa')
  revalidatePath('/fiado')
}

export default async function Venda({ params }: { params: Promise<{ id: string }> }) {
  const { supabase, podeEditar } = await exigirLoja()
  const { id } = await params
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound()
  const [{ data: v }, { data: itens }] = await Promise.all([
    supabase.from('vendas').select('*').eq('id', id).maybeSingle(),
    supabase.from('venda_itens').select('id, produto_id, nome, quantidade, preco_unit, custo_unit').eq('venda_id', id),
  ])
  if (!v) notFound()
  const cancelada = v.status === 'cancelada'
  let parcelas: Parcela[] = []
  if (v.forma_pagamento === 'fiado') {
    const { data } = await supabase.from('parcelas').select('id, numero, de, valor, vence_em, pago_em, forma_paga').eq('venda_id', id).order('numero').order('pago_em', { nullsFirst: false })
    parcelas = (data ?? []) as Parcela[]
  }
  const recebido = parcelas.filter((p) => p.pago_em).reduce((s, p) => s + Number(p.valor), 0)
  const hoje = hojeBr()

  return (
    <>
      <div className="lv-top">
        <div>
          <h1>Venda #{v.numero} {cancelada && <span className="lv-selo erro">cancelada</span>}</h1>
          <p><Link href="/vendas">← Vendas</Link> · {dataHora(v.criado_em)} · {v.canal === 'historico' ? 'Histórico' : nomeForma(v.forma_pagamento)}{v.cliente_nome ? ` · ${v.cliente_nome}` : ''}</p>
        </div>
        {v.canal !== 'historico' && <div className="lv-acoes"><Link href={`/vendas/${v.id}/recibo`} className="lv-btn sec"><Icone nome="imprimir" />Recibo</Link></div>}
      </div>
      <div className="lv-card" style={{ maxWidth: 640 }}>
        <div className="lv-lista">
          {(itens ?? []).map((i) => (
            <div key={i.id}>
              <span>{i.quantidade}× {i.produto_id ? <Link href={`/produtos/${i.produto_id}`} style={{ textDecoration: 'underline' }}>{i.nome}</Link> : i.nome}</span>
              <span className="fim">{brl(i.quantidade * Number(i.preco_unit))}</span>
            </div>
          ))}
          {Number(v.desconto) > 0 && <div><span>Desconto</span><span className="fim">− {brl(v.desconto)}</span></div>}
          <div><strong>Total</strong><span className="fim"><strong>{brl(v.total)}</strong></span></div>
          <div><span style={{ color: 'var(--dim)' }}>Lucro bruto</span><span className="fim">{brl(Number(v.total) - Number(v.custo_total))}</span></div>
        </div>
        {parcelas.length > 0 && (
          <>
            <h2 style={{ marginTop: 20 }}>Fiado</h2>
            <div className="lv-lista">
              {parcelas.map((p) => (
                <div key={p.id}>
                  <span>{nomeParcela(p)} · {p.pago_em ? `paga em ${dataHora(p.pago_em)} (${nomeForma(p.forma_paga ?? '')})` : `vence ${diaBr(p.vence_em)}`}</span>
                  {!cancelada && !p.pago_em && p.vence_em < hoje && <span className="lv-selo erro">atrasada</span>}
                  <span className="fim">{brl(p.valor)}</span>
                </div>
              ))}
            </div>
            {!cancelada && recebido < Number(v.total) && <p style={{ marginTop: 10 }}><Link href="/fiado" className="lv-btn sec pq">Receber em Fiado</Link></p>}
            {!cancelada && recebido > 0 && <p style={{ color: 'var(--dim)', fontSize: 13, marginTop: 10 }}>Já entraram {brl(recebido)}. Se cancelar a venda, combine a devolução com a cliente.</p>}
          </>
        )}
        {!cancelada && podeEditar && v.canal !== 'historico' && (
          <form action={cancelar} style={{ marginTop: 16 }}>
            <input type="hidden" name="id" value={v.id} />
            <button className="lv-btn perigo pq" type="submit">Cancelar venda e devolver ao estoque</button>
          </form>
        )}
      </div>
    </>
  )
}
