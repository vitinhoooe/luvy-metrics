'use client'
import { useRouter } from 'next/navigation'
import { useMemo, useState, useTransition } from 'react'
import { achou } from '@/lib/busca'
import { FORMAS_PAGAMENTO } from '@/lib/constantes'
import { brl } from '@/lib/formato'
import type { ProdPdv } from '../../../vender/Pdv'
import { registrarTroca } from './acoes'

/** pode = quanto ainda dá para devolver; pago = quanto a cliente pagou por peça, já com o desconto da venda */
export type ItemTroca = { id: number; produto_id: string | null; nome: string; pode: number; pago: number }

export function Troca({ venda, itens, produtos, fiado, podeEditar, simular }: { venda: string; itens: ItemTroca[]; produtos: ProdPdv[]; fiado: boolean; podeEditar: boolean; simular?: boolean }) {
  const router = useRouter()
  const [volta, setVolta] = useState<Record<number, number>>({})
  const [leva, setLeva] = useState<Record<string, number>>({})
  const [busca, setBusca] = useState('')
  const [forma, setForma] = useState('pix')
  const [erro, setErro] = useState<string | null>(null)
  const [ok, setOk] = useState(false)
  const [pendente, iniciar] = useTransition()

  const credito = itens.reduce((s, i) => s + Math.round((volta[i.id] ?? 0) * i.pago * 100) / 100, 0)
  const levados = produtos.filter((p) => leva[p.id])
  const novo = levados.reduce((s, p) => s + leva[p.id] * p.preco, 0)
  const dif = Math.round((novo - credito) * 100) / 100
  // a peça devolvida volta ao estoque antes: dá para trocar por outra igual
  const estoque = (p: ProdPdv) => p.quantidade + itens.reduce((s, i) => s + (i.produto_id === p.id ? volta[i.id] ?? 0 : 0), 0)
  const achados = useMemo(() => {
    const t = busca.trim()
    return t ? produtos.filter((p) => p.codigo_barras === t || achou(t, p.nome, p.categoria, p.palavras)).slice(0, 12) : []
  }, [busca, produtos])
  const mudar = (p: ProdPdv, d: number) => {
    const n = (leva[p.id] ?? 0) + d
    if (n > estoque(p)) return setErro(`Só há ${estoque(p)} de ${p.nome}.`)
    setErro(null)
    setLeva((l) => { const { [p.id]: _, ...resto } = l; return n > 0 ? { ...resto, [p.id]: n } : resto })
  }

  function confirmar() {
    setErro(null)
    if (credito <= 0 && !Object.values(volta).some((n) => n > 0)) return setErro('Marque o que a cliente devolveu.')
    iniciar(async () => {
      if (simular) return setOk(true)
      const r = await registrarTroca(venda, Object.entries(volta).map(([item, quantidade]) => ({ item: Number(item), quantidade })), levados.map((p) => ({ produto_id: p.id, quantidade: leva[p.id], preco_unit: p.preco })), forma)
      if (r.erro) return setErro(r.erro)
      router.push(`/vendas/${r.id}`)
    })
  }

  return (
    <div className="lv-pdv">
      <div style={{ display: 'grid', gap: 14, alignContent: 'start' }}>
        <div className="lv-card">
          <h2>O que a cliente devolveu</h2>
          <div className="lv-conta-itens">
            {itens.map((i) => {
              const n = volta[i.id] ?? 0
              return (
                <div key={i.id} style={i.pode ? undefined : { opacity: 0.5 }}>
                  <span>{i.nome}<small>{i.pode ? `até ${i.pode} · pagou ${brl(i.pago)} cada` : 'já devolvido'}</small></span>
                  <span className="lv-qtd">
                    <button type="button" disabled={n <= 0} onClick={() => setVolta({ ...volta, [i.id]: n - 1 })} aria-label={`Menos ${i.nome}`}>−</button>
                    <span>{n}</span>
                    <button type="button" disabled={n >= i.pode} onClick={() => { setErro(null); setVolta({ ...volta, [i.id]: n + 1 }) }} aria-label={`Mais ${i.nome}`}>+</button>
                  </span>
                </div>
              )
            })}
          </div>
        </div>
        <div className="lv-card">
          <h2>O que ela vai levar</h2>
          <input className="lv-input" value={busca} onChange={(e) => setBusca(e.target.value)} placeholder="Buscar produto ou passar o código de barras" aria-label="Buscar produto"
            onKeyDown={(e) => { if (e.key !== 'Enter') return; e.preventDefault(); const p = achados.find((x) => x.codigo_barras === busca.trim()) ?? (achados.length === 1 ? achados[0] : null); if (p) { mudar(p, 1); setBusca('') } }} />
          {achados.length > 0 && (
            <div className="lv-pdv-res" style={{ marginTop: 10 }}>
              {achados.map((p) => (
                <button key={p.id} type="button" className={`lv-prod${leva[p.id] ? ' sel' : ''}`} disabled={estoque(p) - (leva[p.id] ?? 0) <= 0} onClick={() => mudar(p, 1)}>
                  <strong>{p.nome}</strong><span>{estoque(p) - (leva[p.id] ?? 0)} em estoque</span><b>{brl(p.preco)}</b>
                </button>
              ))}
            </div>
          )}
          {busca.trim() && !achados.length && <p style={{ color: 'var(--dim)', marginTop: 10 }}>Nenhum produto encontrado.</p>}
          {levados.length > 0 ? (
            <div className="lv-conta-itens" style={{ marginTop: 12 }}>
              {levados.map((p) => (
                <div key={p.id}>
                  <span>{p.nome}<small>{brl(p.preco)}</small></span>
                  <span className="lv-qtd"><button type="button" onClick={() => mudar(p, -1)} aria-label={`Menos ${p.nome}`}>−</button><span>{leva[p.id]}</span><button type="button" onClick={() => mudar(p, 1)} aria-label={`Mais ${p.nome}`}>+</button></span>
                </div>
              ))}
            </div>
          ) : <p style={{ color: 'var(--dim)', fontSize: 13.5, marginTop: 10 }}>{fiado ? 'Procure a peça nova.' : 'Procure a peça nova. Se ela só devolveu, deixe vazio.'}</p>}
        </div>
      </div>
      <aside className="lv-card lv-carrinho" aria-label="Resumo da troca">
        <h2>Resumo</h2>
        <div className="lv-lista">
          <div><span>Peças novas</span><span className="fim">{brl(novo)}</span></div>
          <div><span>Crédito do que voltou</span><span className="fim">− {brl(credito)}</span></div>
        </div>
        <div className="lv-total"><span>{dif < 0 ? 'Devolver à cliente' : 'Cliente paga'}</span><strong>{brl(Math.abs(dif))}</strong></div>
        {dif !== 0 && (
          <div className="lv-pagto" role="radiogroup" aria-label="Forma de pagamento">
            {FORMAS_PAGAMENTO.map((f) => <button key={f.id} type="button" role="radio" aria-checked={forma === f.id} className={`lv-chip${forma === f.id ? ' on' : ''}`} onClick={() => setForma(f.id)}>{f.nome}</button>)}
          </div>
        )}
        {fiado && <p className="lv-msg alerta" style={{ marginBottom: 10 }}>Esta venda foi fiado: as parcelas continuam iguais, e a peça nova precisa valer o mesmo ou mais. A diferença é paga agora.</p>}
        {erro && <p className="lv-msg erro" role="alert" style={{ marginBottom: 10 }}>{erro}</p>}
        {ok && <p className="lv-msg ok" role="status" style={{ marginBottom: 10 }}>Troca registrada e estoque atualizado.</p>}
        <button type="button" className="lv-btn grande cheio" disabled={!podeEditar || pendente} onClick={confirmar}>{pendente ? 'Registrando…' : 'Registrar troca'}</button>
      </aside>
    </div>
  )
}
