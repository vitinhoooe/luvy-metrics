import Link from 'next/link'
import { notFound, redirect } from 'next/navigation'
import { revalidatePath } from 'next/cache'
import type { Metadata } from 'next'
import { exigirEdicao, exigirLoja, mensagemErro } from '@/lib/sessao'
import { pode } from '@/lib/planos'
import { brl, dataHora } from '@/lib/formato'
import { nomeForma } from '@/lib/constantes'
import { diaBr, hojeBr, nomeParcela, type Parcela } from '@/lib/fiado'
import { Icone } from '@/components/Icone'

export const metadata: Metadata = { title: 'Venda' }

async function cancelar(fd: FormData) {
  'use server'
  const { supabase } = await exigirEdicao('pdv')
  const id = String(fd.get('id') ?? '')
  const { error } = await supabase.rpc('cancelar_venda', { p_venda: id })
  if (error && /^[0-9a-f-]{36}$/i.test(id)) redirect(`/vendas/${id}?erro=${encodeURIComponent(mensagemErro(error))}`)
  revalidatePath(`/vendas/${id}`)
  revalidatePath('/vendas')
  revalidatePath('/painel')
  revalidatePath('/caixa')
  revalidatePath('/fiado')
}

async function mudarVendedora(fd: FormData) {
  'use server'
  const { supabase } = await exigirEdicao('equipe')
  const id = String(fd.get('id') ?? ''), quem = String(fd.get('quem') ?? '')
  const { error } = await supabase.rpc('atribuir_vendedora', { p_venda: id, p_membro: quem || null })
  if (error && /^[0-9a-f-]{36}$/i.test(id)) redirect(`/vendas/${id}?erro=${encodeURIComponent(mensagemErro(error))}`)
  revalidatePath(`/vendas/${id}`)
  revalidatePath('/vendas')
  revalidatePath('/equipe')
}

export default async function Venda({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ erro?: string }> }) {
  const { supabase, podeEditar, assinatura } = await exigirLoja()
  const { id } = await params
  const { erro } = await searchParams
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound()
  const [{ data: v }, { data: itens }, { data: trocas }] = await Promise.all([
    supabase.from('vendas').select('*').eq('id', id).maybeSingle(),
    supabase.from('venda_itens').select('id, produto_id, nome, quantidade, preco_unit, custo_unit').eq('venda_id', id),
    // o que voltou nesta venda (se ela é uma troca) e as trocas feitas depois a partir dela
    supabase.from('troca_itens').select('id, venda_id, origem_id, item_id, nome, quantidade, valor, origem:vendas!troca_itens_origem_id_fkey(numero), troca:vendas!troca_itens_venda_id_fkey(numero, status)').or(`venda_id.eq.${id},origem_id.eq.${id}`),
  ])
  if (!v) notFound()
  const um = <T,>(x: T | T[]) => (Array.isArray(x) ? x[0] : x)
  const voltou = (trocas ?? []).filter((t) => t.venda_id === id)
  const saiu = (trocas ?? []).filter((t) => t.origem_id === id && um(t.troca)?.status === 'concluida')
  const cancelada = v.status === 'cancelada'
  let parcelas: Parcela[] = []
  if (v.forma_pagamento === 'fiado') {
    const { data } = await supabase.from('parcelas').select('id, numero, de, valor, vence_em, pago_em, forma_paga').eq('venda_id', id).order('numero').order('pago_em', { nullsFirst: false })
    parcelas = (data ?? []) as Parcela[]
  }
  const { data: equipe } = await supabase.from('equipe').select('id, nome, ativo').order('nome').limit(200)
  const vendedora = (equipe ?? []).find((m) => m.id === v.vendedor_id)
  const escolhas = (equipe ?? []).filter((m) => m.ativo)
  const recebido = parcelas.filter((p) => p.pago_em).reduce((s, p) => s + Number(p.valor), 0)
  const hoje = hojeBr()

  return (
    <>
      <div className="lv-top">
        <div>
          <h1>Venda #{v.numero} {cancelada && <span className="lv-selo erro">cancelada</span>}</h1>
          <p><Link href="/vendas">← Vendas</Link> · {dataHora(v.criado_em)} · {v.canal === 'historico' ? 'Histórico' : nomeForma(v.forma_pagamento)}{v.cliente_nome ? ` · ${v.cliente_nome}` : ''}</p>
        </div>
        {v.canal !== 'historico' && <div className="lv-acoes"><Link href={`/vendas/${v.id}/recibo`} className="lv-btn sec"><Icone nome="imprimir" />Recibo</Link>{!cancelada && podeEditar && (itens ?? []).length > 0 && <Link href={`/vendas/${v.id}/troca`} className="lv-btn sec">Trocar ou devolver</Link>}</div>}
      </div>
      {erro && <p className="lv-msg erro" role="alert" style={{ maxWidth: 640, marginBottom: 12 }}>{erro.slice(0, 200)}</p>}
      <div className="lv-card" style={{ maxWidth: 640 }}>
        <div className="lv-lista">
          {(itens ?? []).map((i) => (
            <div key={i.id}>
              <span>{i.quantidade}× {i.produto_id ? <Link href={`/produtos/${i.produto_id}`} style={{ textDecoration: 'underline' }}>{i.nome}</Link> : i.nome}</span>
              <span className="fim">{brl(i.quantidade * Number(i.preco_unit))}</span>
            </div>
          ))}
          {voltou.map((t) => <div key={t.id}><span>Voltou {t.quantidade}× {t.nome} · <Link href={`/vendas/${t.origem_id}`} style={{ textDecoration: 'underline' }}>venda #{um(t.origem)?.numero}</Link></span><span className="fim">− {brl(t.valor)}</span></div>)}
          {Number(v.desconto) > 0 && <div><span>Desconto</span><span className="fim">− {brl(v.desconto)}</span></div>}
          <div><strong>{Number(v.total) < 0 ? 'Devolvido à cliente' : 'Total'}</strong><span className="fim"><strong>{brl(Math.abs(Number(v.total)))}</strong></span></div>
          <div><span style={{ color: 'var(--dim)' }}>Lucro bruto</span><span className="fim">{brl(Number(v.total) - Number(v.custo_total))}</span></div>
        </div>
        {v.canal !== 'historico' && (vendedora || (escolhas.length > 0 && !cancelada)) && (
          <div className="lv-venda-quem">
            <span>{vendedora ? <>Vendida por <strong>{vendedora.nome}</strong>{cancelada ? '' : <> · comissão de {brl(Number(v.total) * Number(v.comissao_pct) / 100)}</>}</> : 'Sem vendedora marcada'}</span>
            {!cancelada && escolhas.length > 0 && pode(assinatura, 'equipe') && (
              <form action={mudarVendedora}>
                <input type="hidden" name="id" value={v.id} />
                <select key={v.vendedor_id ?? ''} name="quem" aria-label="Quem vendeu" defaultValue={vendedora?.ativo ? vendedora.id : ''}><option value="">Ninguém</option>{escolhas.map((m) => <option key={m.id} value={m.id}>{m.nome}</option>)}</select>
                <button className="lv-btn sec pq" type="submit">Trocar</button>
              </form>
            )}
          </div>
        )}
        {saiu.length > 0 && <p className="lv-msg alerta" style={{ marginTop: 14 }}>Teve troca: {saiu.map((t, n) => <span key={t.id}>{n > 0 && ', '}{t.quantidade}× {t.nome} voltou na <Link href={`/vendas/${t.venda_id}`} style={{ textDecoration: 'underline' }}>venda #{um(t.troca)?.numero}</Link></span>)}.</p>}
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
            <button className="lv-btn perigo pq" type="submit">{voltou.length ? 'Cancelar esta troca' : 'Cancelar venda e devolver ao estoque'}</button>
          </form>
        )}
      </div>
    </>
  )
}
