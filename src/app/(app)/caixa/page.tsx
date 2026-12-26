import type { Metadata } from 'next'
import Link from 'next/link'
import { exigirLoja } from '@/lib/sessao'
import { pode } from '@/lib/planos'
import { brl, dataHora, qtd } from '@/lib/formato'
import { FIADO_LIGADO, FORMAS_PAGAMENTO } from '@/lib/constantes'
import { FormAbrir, FormFechar } from './Forms'

export const metadata: Metadata = { title: 'Caixa' }

type Venda = { total: number; custo_total: number; forma_pagamento: string }

export default async function Caixa() {
  const { supabase, podeEditar, assinatura } = await exigirLoja()
  if (!pode(assinatura, 'caixa')) {
    return (
      <>
        <div className="lv-top"><div><h1>Caixa</h1><p>Abrir e fechar o caixa da loja física, com o troco e o dinheiro da gaveta.</p></div></div>
        <div className="lv-card" style={{ maxWidth: 620 }}>
          <p style={{ marginBottom: 14 }}>O caixa da loja física faz parte dos planos <strong>Starter</strong> e <strong>Pro</strong>. No Revendedora, suas vendas do WhatsApp e do Instagram ficam em Vendas.</p>
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            <Link href="/vendas" className="lv-btn sec">Ver minhas vendas</Link>
            <Link href="/planos" className="lv-btn">Ver planos</Link>
          </div>
        </div>
      </>
    )
  }
  const [{ data: aberto }, { data: fechados }] = await Promise.all([
    supabase.from('caixas').select('id, troco_inicial, aberto_em').eq('status', 'aberto').maybeSingle(),
    supabase.from('caixas').select('id, troco_inicial, valor_contado, aberto_em, fechado_em, observacao').eq('status', 'fechado').order('fechado_em', { ascending: false }).limit(10),
  ])

  // fiado: a venda não é dinheiro na gaveta, mas o que a cliente paga entra no caixa do dia em que pagou.
  // (consulta separada: venda cancelada não apaga o dinheiro que já entrou)
  const idsCaixas = [...(aberto ? [aberto.id] : []), ...(fechados ?? []).map((c) => c.id)]
  const fiado = new Map<string, { dinheiro: number; total: number }>()
  if (FIADO_LIGADO && idsCaixas.length) {
    const { data } = await supabase.from('parcelas').select('caixa_id, valor, forma_paga').in('caixa_id', idsCaixas).not('pago_em', 'is', null)
    ;(data ?? []).forEach((p) => {
      const c = fiado.get(p.caixa_id) ?? { dinheiro: 0, total: 0 }
      fiado.set(p.caixa_id, { total: c.total + Number(p.valor), dinheiro: c.dinheiro + (p.forma_paga === 'dinheiro' ? Number(p.valor) : 0) })
    })
  }

  let vendas: Venda[] = []
  if (aberto) {
    const { data } = await supabase.from('vendas').select('total, custo_total, forma_pagamento').eq('caixa_id', aberto.id).eq('status', 'concluida')
    vendas = (data ?? []) as Venda[]
  }
  const formas = FIADO_LIGADO ? [...FORMAS_PAGAMENTO, { id: 'fiado', nome: 'Fiado' }] : FORMAS_PAGAMENTO
  const porForma = formas.map((f) => ({ ...f, total: vendas.filter((v) => v.forma_pagamento === f.id).reduce((s, v) => s + Number(v.total), 0) }))
  const total = vendas.reduce((s, v) => s + Number(v.total), 0)
  const lucro = total - vendas.reduce((s, v) => s + Number(v.custo_total), 0)
  const dinheiro = porForma.find((f) => f.id === 'dinheiro')!.total
  const recebidoFiado = (aberto && fiado.get(aberto.id)) || { dinheiro: 0, total: 0 }
  const esperado = Number(aberto?.troco_inicial ?? 0) + dinheiro + recebidoFiado.dinheiro

  // para o histórico: total vendido em dinheiro em cada caixa fechado
  const ids = (fechados ?? []).map((c) => c.id)
  const dinheiroPorCaixa = new Map<string, number>()
  if (ids.length) {
    const { data } = await supabase.from('vendas').select('caixa_id, total').in('caixa_id', ids).eq('status', 'concluida').eq('forma_pagamento', 'dinheiro')
    ;(data ?? []).forEach((v) => dinheiroPorCaixa.set(v.caixa_id, (dinheiroPorCaixa.get(v.caixa_id) ?? 0) + Number(v.total)))
  }

  return (
    <>
      <div className="lv-top">
        <div>
          <h1>Caixa</h1>
          <p>{aberto ? `Aberto ${dataHora(aberto.aberto_em)}` : 'Abra o caixa no começo do dia e feche no fim para conferir o dinheiro.'}</p>
        </div>
      </div>

      {!aberto ? (
        <div className="lv-card"><h2>Abrir caixa</h2><FormAbrir podeEditar={podeEditar} /></div>
      ) : (
        <div className="lv-grid c2" style={{ alignItems: 'start' }}>
          <div className="lv-card">
            <h2>Resumo do caixa <small>{qtd(vendas.length, 'venda', 'vendas')}</small></h2>
            <div className="lv-lista">
              {porForma.map((f) => <div key={f.id}><span style={{ minWidth: 70 }}>{f.nome}</span><span className="lv-barra" aria-hidden><i style={{ width: `${total ? (f.total / total) * 100 : 0}%` }} /></span><span className="fim">{brl(f.total)}</span></div>)}
              <div><strong>Total vendido</strong><span className="fim"><strong>{brl(total)}</strong></span></div>
              {recebidoFiado.total > 0 && <div><span style={{ color: 'var(--dim)' }}>Recebido de fiado (entradas e parcelas)</span><span className="fim">{brl(recebidoFiado.total)}</span></div>}
              <div><span style={{ color: 'var(--dim)' }}>Lucro bruto (preço − custo)</span><span className="fim">{brl(lucro)}</span></div>
            </div>
          </div>
          <div className="lv-card">
            <h2>Fechar caixa</h2>
            <div className="lv-lista" style={{ marginBottom: 14 }}>
              <div><span>Troco inicial</span><span className="fim">{brl(aberto.troco_inicial)}</span></div>
              <div><span>+ Vendas em dinheiro</span><span className="fim">{brl(dinheiro)}</span></div>
              {recebidoFiado.dinheiro > 0 && <div><span>+ Fiado recebido em dinheiro</span><span className="fim">{brl(recebidoFiado.dinheiro)}</span></div>}
              <div><strong>Deve ter na gaveta</strong><span className="fim"><strong>{brl(esperado)}</strong></span></div>
            </div>
            <FormFechar id={aberto.id} esperado={esperado} podeEditar={podeEditar} />
          </div>
        </div>
      )}

      {!!fechados?.length && (
        <div className="lv-card" style={{ marginTop: 14 }}>
          <h2>Caixas fechados</h2>
          <div className="lv-lista">
            {fechados.map((c) => {
              const esp = Number(c.troco_inicial) + (dinheiroPorCaixa.get(c.id) ?? 0) + (fiado.get(c.id)?.dinheiro ?? 0)
              const dif = Number(c.valor_contado ?? 0) - esp
              return (
                <div key={c.id}>
                  <span>{dataHora(c.aberto_em)} → {c.fechado_em ? dataHora(c.fechado_em) : ''}{c.observacao ? <span style={{ color: 'var(--dim)' }}> · {c.observacao}</span> : null}</span>
                  <span className="fim">
                    {Math.abs(dif) < 0.01 ? <span className="lv-selo ok">bateu</span> : <span className="lv-selo erro">{dif > 0 ? '+' : '−'}{brl(Math.abs(dif))}</span>}
                  </span>
                </div>
              )
            })}
          </div>
        </div>
      )}
    </>
  )
}
