'use client'
import Link from 'next/link'
import { useState, useTransition } from 'react'
import { lembreteCondicional, pecas, valorCondicional, type CondicionalCliente } from '@/lib/condicional'
import { CANAIS_PDV, FORMAS_PAGAMENTO } from '@/lib/constantes'
import { diaBr, diasAte, dividir, MAX_PARCELAS, somarMeses } from '@/lib/fiado'
import { brl, paraNumero, qtd } from '@/lib/formato'
import { norm } from '@/lib/busca'
import { linkWhatsApp } from '@/lib/pedidos'
import { fecharCondicional } from './acoes'

export function Condicional({ abertas: a0, fechadas: f0, hoje, loja, podeEditar, lojaFisica = true, simular }: {
  abertas: CondicionalCliente[]; fechadas: CondicionalCliente[]; hoje: string; loja: string; podeEditar: boolean; lojaFisica?: boolean; simular?: boolean
}) {
  // na prévia as listas mudam só na tela
  const [sim, setSim] = useState({ abertas: a0, fechadas: f0 })
  const { abertas, fechadas } = simular ? sim : { abertas: a0, fechadas: f0 }
  const [aba, setAba] = useState<'abertas' | 'fechadas'>('abertas')
  const [busca, setBusca] = useState('')
  const [alvo, setAlvo] = useState<CondicionalCliente | null>(null)
  const [ficou, setFicou] = useState<Record<number, number>>({})
  const [forma, setForma] = useState('pix')
  const [canal, setCanal] = useState<string>(lojaFisica ? 'balcao' : 'whatsapp')
  const [desconto, setDesconto] = useState('')
  const [parcelas, setParcelas] = useState(1)
  const [primeiro, setPrimeiro] = useState('')
  const [erro, setErro] = useState<string | null>(null)
  const [ok, setOk] = useState<string | null>(null)
  const [pendente, iniciar] = useTransition()

  const atrasadas = abertas.filter((c) => c.volta_em < hoje)
  const lista = (aba === 'abertas' ? abertas : fechadas).filter((c) => norm(`${c.cliente} ${c.itens.map((i) => i.nome).join(' ')}`).includes(norm(busca.trim())))
  const sub = alvo ? alvo.itens.reduce((s, i) => s + (ficou[i.id] ?? 0) * i.preco_unit, 0) : 0
  const desc = Math.min(Math.max(paraNumero(desconto) ?? 0, 0), sub)
  const total = Math.round((sub - desc) * 100) / 100
  const comprou = Object.values(ficou).some((n) => n > 0)
  const venc = primeiro || somarMeses(hoje, 1)

  function abrir(c: CondicionalCliente) { setAlvo(c); setFicou({}); setForma('pix'); setDesconto(''); setParcelas(1); setPrimeiro(''); setErro(null); setOk(null) }

  function fechar() {
    if (!alvo) return
    setErro(null)
    iniciar(async () => {
      if (simular) {
        const pronta = { ...alvo, fechado_em: `${hoje}T15:00:00Z`, itens: alvo.itens.map((i) => ({ ...i, vendeu: ficou[i.id] ?? 0 })) }
        setSim((s) => ({ abertas: s.abertas.filter((c) => c.id !== alvo.id), fechadas: [pronta, ...s.fechadas] }))
      } else {
        const r = await fecharCondicional(alvo.id, { vendidos: Object.entries(ficou).map(([item, quantidade]) => ({ item: Number(item), quantidade })), forma, desconto: desc, canal, parcelas, primeiro: venc })
        if (r.erro) return setErro(r.erro)
      }
      setOk(comprou ? `${alvo.cliente} ficou com ${qtd(Object.values(ficou).reduce((s, n) => s + n, 0), 'peça', 'peças')}: ${brl(total)}. O resto voltou ao estoque.` : `Tudo de ${alvo.cliente} voltou ao estoque.`)
      setAlvo(null)
    })
  }

  if (!abertas.length && !fechadas.length) {
    return (
      <div className="lv-card lv-vazio">
        <h3>Nenhuma peça em condicional</h3>
        <p>Em Vender, escolha as peças e toque em “Condicional”. Elas saem do estoque e ficam aqui até a cliente voltar.</p>
        <div className="lv-acoes"><Link href={simular ? '/previa/vender' : '/vender'} className="lv-btn">Ir para Vender</Link></div>
      </div>
    )
  }

  return (
    <>
      <div className="lv-grid c4" style={{ marginBottom: 14 }}>
        <div className="lv-kpi"><span>Com clientes agora</span><strong>{brl(abertas.reduce((s, c) => s + valorCondicional(c), 0))}</strong><small>{qtd(abertas.reduce((s, c) => s + pecas(c), 0), 'peça', 'peças')}</small></div>
        <div className="lv-kpi"><span>Condicionais abertas</span><strong>{abertas.length}</strong><small>{qtd(new Set(abertas.map((c) => c.whatsapp ?? c.cliente)).size, 'cliente', 'clientes')}</small></div>
        <div className="lv-kpi"><span>Passaram da data</span><strong style={atrasadas.length ? { color: 'var(--err)' } : undefined}>{atrasadas.length}</strong><small>{brl(atrasadas.reduce((s, c) => s + valorCondicional(c), 0))}</small></div>
        <div className="lv-kpi"><span>Peças que ficaram</span><strong>{(() => { const f = fechadas.reduce((s, c) => s + pecas(c), 0), v = fechadas.reduce((s, c) => s + c.itens.reduce((x, i) => x + i.vendeu, 0), 0); return f ? `${Math.round((v / f) * 100)}%` : '—' })()}</strong><small>das últimas fechadas</small></div>
      </div>
      <div className="lv-filtros">
        <div className="lv-chips lv-abas">
          {([['abertas', 'Com clientes', abertas.length], ['fechadas', 'Fechadas', fechadas.length]] as const).map(([id, nome, n]) => (
            <button key={id} type="button" aria-pressed={aba === id} className={`lv-chip${aba === id ? ' on' : ''}`} onClick={() => setAba(id)}>{nome} <em>{n}</em></button>
          ))}
        </div>
        <input className="lv-input" value={busca} onChange={(e) => setBusca(e.target.value)} placeholder="Buscar cliente ou peça" aria-label="Buscar cliente ou peça" />
      </div>
      {ok && <p className="lv-msg ok" role="status" style={{ marginBottom: 12 }}>{ok}</p>}
      <div className="lv-tabela-wrap">
        <table className="lv-tabela">
          <thead><tr><th>Cliente</th><th>Peças</th><th>{aba === 'abertas' ? 'Volta até' : 'Fechada em'}</th><th className="dir esconde-cel">Valor</th><th /></tr></thead>
          <tbody>
            {lista.map((c) => {
              const d = diasAte(c.volta_em, hoje)
              return (
                <tr key={c.id}>
                  <td><strong>{c.cliente}</strong><div className="sub">Nº {c.numero} · saiu {diaBr(new Date(Date.parse(c.criado_em) - 3 * 3600_000).toISOString())}</div></td>
                  <td>{c.itens.map((i) => <div key={i.id}>{i.quantidade}× {i.nome}{c.fechado_em && <span className="sub"> · {i.vendeu === 0 ? 'voltou' : i.vendeu === i.quantidade ? 'ficou' : `ficou ${i.vendeu}`}</span>}</div>)}</td>
                  <td>{c.fechado_em ? diaBr(new Date(Date.parse(c.fechado_em) - 3 * 3600_000).toISOString()) : <>{diaBr(c.volta_em)}{d <= 1 && <div><span className={`lv-selo ${d < 0 ? 'erro' : 'alerta'}`}>{d < 0 ? `passou ${qtd(-d, 'dia', 'dias')}` : d === 0 ? 'volta hoje' : 'volta amanhã'}</span></div>}</>}</td>
                  <td className="dir esconde-cel">{brl(valorCondicional(c))}</td>
                  <td>
                    <div className="lv-fiado-acoes">
                      {c.fechado_em
                        ? c.venda_id && <Link className="lv-btn fant pq" href={`/vendas/${c.venda_id}`}>Ver venda</Link>
                        : <>
                            {c.whatsapp && <a className="lv-btn sec pq" target="_blank" rel="noopener noreferrer" href={linkWhatsApp(c.whatsapp, lembreteCondicional(c, loja, hoje))}>Lembrar</a>}
                            <button type="button" className="lv-btn pq" disabled={!podeEditar || pendente} onClick={() => abrir(c)}>Cliente voltou</button>
                          </>}
                    </div>
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>
      {lista.length === 0 && <p style={{ color: 'var(--dim)', marginTop: 12 }}>{busca ? 'Nada encontrado com esse nome.' : aba === 'abertas' ? 'Nenhuma peça com cliente agora.' : 'Nenhuma condicional fechada ainda.'}</p>}

      {alvo && (
        <div className="lv-modal-fundo" onClick={() => !pendente && setAlvo(null)} onKeyDown={(e) => e.key === 'Escape' && !pendente && setAlvo(null)}>
          <form className="lv-modal lv-modal-alto" role="dialog" aria-modal="true" aria-label="Fechar condicional" onClick={(e) => e.stopPropagation()} onSubmit={(e) => { e.preventDefault(); fechar() }}>
            <h3>Com o que {alvo.cliente} ficou?</h3>
            <div className="lv-conta-itens">
              {alvo.itens.map((i) => {
                const n = ficou[i.id] ?? 0
                return (
                  <div key={i.id}>
                    <span>{i.nome}<small>levou {i.quantidade} · {brl(i.preco_unit)}</small></span>
                    <span className="lv-qtd">
                      <button type="button" disabled={n <= 0} onClick={() => setFicou({ ...ficou, [i.id]: n - 1 })} aria-label={`Menos ${i.nome}`}>−</button>
                      <span>{n}</span>
                      <button type="button" disabled={n >= i.quantidade} onClick={() => setFicou({ ...ficou, [i.id]: n + 1 })} aria-label={`Mais ${i.nome}`}>+</button>
                    </span>
                  </div>
                )
              })}
            </div>
            {comprou && (
              <>
                <div className="lv-pagto" role="radiogroup" aria-label="Forma de pagamento">
                  {[...FORMAS_PAGAMENTO, { id: 'fiado', nome: 'Fiado' }].map((f) => <button key={f.id} type="button" role="radio" aria-checked={forma === f.id} className={`lv-chip${forma === f.id ? ' on' : ''}`} onClick={() => setForma(f.id)}>{f.nome}</button>)}
                </div>
                <div className="lv-fiado-form">
                  <div className="lv-campo"><label htmlFor="cd-desc">Desconto (R$)</label><input id="cd-desc" className="lv-input mono" inputMode="decimal" placeholder="0,00" value={desconto} onChange={(e) => setDesconto(e.target.value)} /></div>
                  <div className="lv-campo"><label htmlFor="cd-canal">Onde vendeu</label><select id="cd-canal" value={canal} onChange={(e) => setCanal(e.target.value)}>{CANAIS_PDV.filter((c) => lojaFisica || c.id !== 'balcao').map((c) => <option key={c.id} value={c.id}>{c.nome}</option>)}</select></div>
                  {forma === 'fiado' && <>
                    <div className="lv-campo"><label htmlFor="cd-n">Parcelas</label><select id="cd-n" value={parcelas} onChange={(e) => setParcelas(Number(e.target.value))}>{Array.from({ length: MAX_PARCELAS }, (_, i) => <option key={i} value={i + 1}>{i + 1}x{total > 0 ? ` de ${brl(dividir(total, i + 1, venc)[i].valor)}` : ''}</option>)}</select></div>
                    <div className="lv-campo"><label htmlFor="cd-data">1º vencimento</label><input id="cd-data" className="lv-input" type="date" min={hoje} value={venc} onChange={(e) => setPrimeiro(e.target.value)} /></div>
                  </>}
                </div>
                <div className="lv-total"><span>Total</span><strong>{brl(total)}</strong></div>
              </>
            )}
            {erro && <p className="lv-msg erro" role="alert" style={{ marginBottom: 10 }}>{erro}</p>}
            <div className="lv-acoes">
              <button type="submit" className="lv-btn" disabled={pendente}>{pendente ? 'Registrando…' : comprou ? 'Registrar venda' : 'Devolveu tudo'}</button>
              <button type="button" className="lv-btn fant" disabled={pendente} onClick={() => setAlvo(null)}>Voltar</button>
            </div>
          </form>
        </div>
      )}
    </>
  )
}
