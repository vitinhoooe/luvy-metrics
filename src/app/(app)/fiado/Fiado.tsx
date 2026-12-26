'use client'
import Link from 'next/link'
import { useState, useTransition } from 'react'
import { FORMAS_PAGAMENTO, nomeForma } from '@/lib/constantes'
import { diaBr, diasAte, lembrete, nomeParcela, type ParcelaCliente } from '@/lib/fiado'
import { brl, paraNumero, qtd } from '@/lib/formato'
import { linkWhatsApp } from '@/lib/pedidos'
import { desfazerRecebimento, receberParcela } from './acoes'

const soma = (l: ParcelaCliente[]) => l.reduce((s, p) => s + p.valor, 0)
const norm = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase()
const vencimento = (d: number) => (d < 0 ? `atrasada ${qtd(-d, 'dia', 'dias')}` : d === 0 ? 'vence hoje' : d <= 7 ? `vence em ${qtd(d, 'dia', 'dias')}` : null)

export function Fiado({ abertas: a0, pagas: p0, hoje, loja, podeEditar, simular }: { abertas: ParcelaCliente[]; pagas: ParcelaCliente[]; hoje: string; loja: string; podeEditar: boolean; simular?: boolean }) {
  // na prévia as listas mudam só na tela; no app elas voltam atualizadas do servidor
  const [sim, setSim] = useState({ abertas: a0, pagas: p0 })
  const { abertas, pagas } = simular ? sim : { abertas: a0, pagas: p0 }
  const [aba, setAba] = useState<'abertas' | 'atrasadas' | 'pagas'>('abertas')
  const [busca, setBusca] = useState('')
  const [alvo, setAlvo] = useState<ParcelaCliente | null>(null)
  const [valor, setValor] = useState('')
  const [forma, setForma] = useState('pix')
  const [erro, setErro] = useState<string | null>(null)
  const [ok, setOk] = useState<string | null>(null)
  const [pendente, iniciar] = useTransition()

  const atrasadas = abertas.filter((p) => p.vence_em < hoje)
  const semana = abertas.filter((p) => { const d = diasAte(p.vence_em, hoje); return d >= 0 && d <= 7 })
  const lista = (aba === 'abertas' ? abertas : aba === 'atrasadas' ? atrasadas : pagas).filter((p) => norm(p.cliente).includes(norm(busca.trim())))

  function abrir(p: ParcelaCliente) { setAlvo(p); setValor(p.valor.toFixed(2).replace('.', ',')); setForma('pix'); setErro(null); setOk(null) }

  function receber() {
    if (!alvo) return
    const v = Math.round((paraNumero(valor) ?? 0) * 100) / 100
    if (v <= 0 || v > alvo.valor) return setErro('Informe um valor maior que zero e até o valor da parcela.')
    iniciar(async () => {
      if (simular) {
        setSim((s) => ({
          abertas: s.abertas.flatMap((p) => (p.id !== alvo.id ? [p] : v < p.valor ? [{ ...p, id: p.id + 'r', valor: Math.round((p.valor - v) * 100) / 100 }] : [])),
          pagas: [{ ...alvo, valor: v, pago_em: `${hoje}T15:00:00Z`, forma_paga: forma }, ...s.pagas],
        }))
      } else {
        const r = await receberParcela(alvo.id, v, forma)
        if (r.erro) return setErro(r.erro)
      }
      setOk(`${brl(v)} de ${alvo.cliente} recebido.${v < alvo.valor ? ` Ficaram ${brl(alvo.valor - v)} em aberto.` : ''}`)
      setAlvo(null)
    })
  }

  function desfazer(p: ParcelaCliente) {
    setErro(null); setOk(null)
    iniciar(async () => {
      if (simular) setSim((s) => ({ abertas: [...s.abertas, { ...p, pago_em: null, forma_paga: null }].sort((a, b) => a.vence_em.localeCompare(b.vence_em)), pagas: s.pagas.filter((x) => x.id !== p.id) }))
      else {
        const r = await desfazerRecebimento(p.id)
        if (r.erro) return setErro(r.erro)
      }
      setOk(`A parcela de ${p.cliente} voltou a ficar em aberto.`)
    })
  }

  if (!abertas.length && !pagas.length) {
    return (
      <div className="lv-card lv-vazio">
        <h3>Nenhuma venda fiado ainda</h3>
        <p>Na hora de vender, escolha “Fiado” na forma de pagamento. As parcelas aparecem aqui, com aviso das atrasadas.</p>
        <div className="lv-acoes"><Link href={simular ? '/previa/vender' : '/vender'} className="lv-btn">Ir para Vender</Link></div>
      </div>
    )
  }

  return (
    <>
      <div className="lv-grid c4" style={{ marginBottom: 14 }}>
        <div className="lv-kpi"><span>A receber</span><strong>{brl(soma(abertas))}</strong><small>{qtd(new Set(abertas.map((p) => p.whatsapp ?? p.cliente)).size, 'cliente', 'clientes')}</small></div>
        <div className="lv-kpi"><span>Atrasado</span><strong style={atrasadas.length ? { color: 'var(--err)' } : undefined}>{brl(soma(atrasadas))}</strong><small>{qtd(atrasadas.length, 'parcela', 'parcelas')}</small></div>
        <div className="lv-kpi"><span>Vence em 7 dias</span><strong>{brl(soma(semana))}</strong><small>{qtd(semana.length, 'parcela', 'parcelas')}</small></div>
        <div className="lv-kpi"><span>Últimos recebimentos</span><strong>{brl(soma(pagas))}</strong><small>{qtd(pagas.length, 'pagamento', 'pagamentos')}</small></div>
      </div>
      <div className="lv-filtros">
        <div className="lv-chips lv-abas">
          {([['abertas', 'Em aberto', abertas.length], ['atrasadas', 'Atrasadas', atrasadas.length], ['pagas', 'Recebidas', pagas.length]] as const).map(([id, nome, n]) => (
            <button key={id} type="button" aria-pressed={aba === id} className={`lv-chip${aba === id ? ' on' : ''}`} onClick={() => setAba(id)}>{nome} <em>{n}</em></button>
          ))}
        </div>
        <input className="lv-input" value={busca} onChange={(e) => setBusca(e.target.value)} placeholder="Buscar cliente" aria-label="Buscar cliente" />
      </div>
      {ok && <p className="lv-msg ok" role="status" style={{ marginBottom: 12 }}>{ok}</p>}
      {erro && !alvo && <p className="lv-msg erro" role="alert" style={{ marginBottom: 12 }}>{erro}</p>}
      <div className="lv-tabela-wrap">
        <table className="lv-tabela">
          <thead><tr><th>Cliente</th><th className="esconde-cel">Parcela</th><th>{aba === 'pagas' ? 'Pagou' : 'Vencimento'}</th><th className="dir">Valor</th><th /></tr></thead>
          <tbody>
            {lista.map((p) => {
              const d = diasAte(p.vence_em, hoje), aviso = vencimento(d)
              return (
                <tr key={p.id}>
                  <td><strong>{p.cliente}</strong><div className="sub"><Link href={simular ? '/previa/recibo' : `/vendas/${p.venda_id}`}>Venda #{p.venda_numero}</Link></div></td>
                  <td className="esconde-cel">{nomeParcela(p)}</td>
                  <td>{p.pago_em ? <>{diaBr(new Date(Date.parse(p.pago_em) - 3 * 3600_000).toISOString())}<div className="sub">{nomeForma(p.forma_paga ?? '')}</div></> : <>{diaBr(p.vence_em)}{aviso && <div><span className={`lv-selo ${d < 0 ? 'erro' : 'alerta'}`}>{aviso}</span></div>}</>}</td>
                  <td className="dir">{brl(p.valor)}</td>
                  <td>
                    <div className="lv-fiado-acoes">
                      {p.pago_em
                        ? p.numero > 0 && <button type="button" className="lv-btn fant pq" disabled={!podeEditar || pendente} onClick={() => desfazer(p)}>Desfazer</button>
                        : <>
                            {p.whatsapp && <a className="lv-btn sec pq" target="_blank" rel="noopener noreferrer" href={linkWhatsApp(p.whatsapp, lembrete(p, loja, hoje))}>Lembrar</a>}
                            <button type="button" className="lv-btn pq" disabled={!podeEditar || pendente} onClick={() => abrir(p)}>Receber</button>
                          </>}
                    </div>
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>
      {lista.length === 0 && <p style={{ color: 'var(--dim)', marginTop: 12 }}>{busca ? 'Nenhuma cliente com esse nome.' : aba === 'atrasadas' ? 'Ninguém está atrasado.' : 'Nada por aqui.'}</p>}

      {alvo && (
        <div className="lv-modal-fundo" onClick={() => !pendente && setAlvo(null)} onKeyDown={(e) => e.key === 'Escape' && !pendente && setAlvo(null)}>
          <form className="lv-modal" role="dialog" aria-modal="true" aria-label="Receber parcela" onClick={(e) => e.stopPropagation()} onSubmit={(e) => { e.preventDefault(); receber() }}>
            <h3>Receber de {alvo.cliente}</h3>
            <div className="lv-campo">
              <label htmlFor="rec-valor">Quanto a cliente pagou (R$)</label>
              <input id="rec-valor" autoFocus className="lv-input grande mono" inputMode="decimal" value={valor} onChange={(e) => setValor(e.target.value)} />
              <small>{nomeParcela(alvo)}: {brl(alvo.valor)}. Se pagar menos, o resto continua em aberto.</small>
            </div>
            <div className="lv-pagto" role="radiogroup" aria-label="Como pagou">
              {FORMAS_PAGAMENTO.map((f) => <button key={f.id} type="button" role="radio" aria-checked={forma === f.id} className={`lv-chip${forma === f.id ? ' on' : ''}`} onClick={() => setForma(f.id)}>{f.nome}</button>)}
            </div>
            {erro && <p className="lv-msg erro" role="alert" style={{ marginBottom: 10 }}>{erro}</p>}
            <div className="lv-acoes">
              <button type="submit" className="lv-btn" disabled={pendente}>{pendente ? 'Registrando…' : 'Confirmar recebimento'}</button>
              <button type="button" className="lv-btn fant" disabled={pendente} onClick={() => setAlvo(null)}>Voltar</button>
            </div>
          </form>
        </div>
      )}
    </>
  )
}
