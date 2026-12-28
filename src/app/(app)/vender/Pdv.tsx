'use client'
import Link from 'next/link'
import { useEffect, useMemo, useRef, useState, useTransition } from 'react'
import { achou } from '@/lib/busca'
import { brl, paraNumero, qtd } from '@/lib/formato'
import { CANAIS_PDV, FORMAS_PAGAMENTO } from '@/lib/constantes'
import { diaBr, dividir, hojeBr, MAX_PARCELAS, somarMeses } from '@/lib/fiado'
import { Icone } from '@/components/Icone'
import { criarCondicional } from '../condicional/acoes'
import { finalizarVenda, type DadosFiado, type ItemCarrinho } from './acoes'

const FIADO_VAZIO = { cliente: '', whatsapp: '', entrada: '', formaEntrada: 'pix', parcelas: 1, primeiro: '' }

export type ProdPdv = { id: string; nome: string; preco: number; quantidade: number; codigo_barras: string | null; categoria: string | null; palavras?: string | null }
type Linha = { p: ProdPdv; qtd: number }


type Resultado = { erro: string } | { ok: true; id: string; numero: number; total: number }
/** Quando quem vende é a vendedora: sem fiado nem condicional, com limite de desconto. */
export type ModoVendedora = { descontoMax: number; vender?: (itens: ItemCarrinho[], forma: string, desconto: number, canal: string) => Promise<Resultado> }

export function Pdv({ produtos, caixaAberto, podeEditar, simular, fiado, lojaFisica = true, equipe = [], vendedora }: { equipe?: { id: string; nome: string }[]; vendedora?: ModoVendedora; fiado?: boolean; produtos: ProdPdv[]; caixaAberto: boolean; podeEditar: boolean; simular?: boolean; lojaFisica?: boolean }) {
  const [busca, setBusca] = useState('')
  const [carrinho, setCarrinho] = useState<Linha[]>([])
  const [forma, setForma] = useState<string>('pix')
  const [canal, setCanal] = useState<string>(lojaFisica ? 'balcao' : 'whatsapp')
  const [desconto, setDesconto] = useState('')
  const [quem, setQuem] = useState('')
  const [erro, setErro] = useState<string | null>(null)
  const [feito, setFeito] = useState<{ id: string; numero: number; total: number } | null>(null)
  const [fi, setFi] = useState(FIADO_VAZIO)
  const [volta, setVolta] = useState(() => hojeBr(Date.now() + 3 * 86_400_000))
  const [saiu, setSaiu] = useState<number | null>(null)
  const [pendente, iniciar] = useTransition()
  const buscaRef = useRef<HTMLInputElement>(null)
  const [estoque, setEstoque] = useState(() => new Map(produtos.map((p) => [p.id, p.quantidade])))
  const [pulo, setPulo] = useState(0)
  const [comemora, setComemora] = useState<{ numero: number; total: number } | null>(null)
  const numeroSimulado = useRef(128)

  useEffect(() => { buscaRef.current?.focus() }, [])

  const resultados = useMemo(() => {
    const t = busca.trim()
    const lista = t ? produtos.filter((p) => p.codigo_barras === t || achou(t, p.nome, p.categoria, p.palavras)) : produtos
    return lista.slice(0, 40)
  }, [busca, produtos])

  const noCarrinho = (id: string) => carrinho.find((l) => l.p.id === id)?.qtd ?? 0
  const disponivel = (p: ProdPdv) => (estoque.get(p.id) ?? 0) - noCarrinho(p.id)

  function adicionar(p: ProdPdv) {
    setFeito(null); setErro(null); setSaiu(null)
    if (disponivel(p) <= 0) return setErro(`Sem estoque de ${p.nome}.`)
    setCarrinho((c) => {
      const ja = c.find((l) => l.p.id === p.id)
      return ja ? c.map((l) => (l.p.id === p.id ? { ...l, qtd: l.qtd + 1 } : l)) : [...c, { p, qtd: 1 }]
    })
    setPulo((n) => n + 1)
  }
  function mudarQtd(id: string, delta: number) {
    setCarrinho((c) => c.flatMap((l) => {
      if (l.p.id !== id) return [l]
      const q = l.qtd + delta
      if (q <= 0) return []
      if (delta > 0 && (estoque.get(id) ?? 0) < q) { setErro(`Só há ${estoque.get(id)} de ${l.p.nome}.`); return [l] }
      return [{ ...l, qtd: q }]
    }))
  }

  // leitor de código de barras: digita o código + Enter
  function aoEnter(e: React.KeyboardEvent<HTMLInputElement>) {
    if (e.key !== 'Enter') return
    e.preventDefault()
    const t = busca.trim()
    const porCodigo = produtos.find((p) => p.codigo_barras && p.codigo_barras === t)
    const alvo = porCodigo ?? (resultados.length === 1 ? resultados[0] : null)
    if (alvo) { adicionar(alvo); setBusca('') }
  }

  const subtotal = carrinho.reduce((s, l) => s + l.qtd * Number(l.p.preco), 0)
  const condicional = forma === 'condicional'
  const desc = condicional ? 0 : Math.min(Math.max(paraNumero(desconto) ?? 0, 0), subtotal)
  const total = subtotal - desc
  const entrada = Math.min(Math.max(paraNumero(fi.entrada) ?? 0, 0), total)
  const primeiro = fi.primeiro || somarMeses(hojeBr(), 1)
  const parcelas = forma === 'fiado' && total - entrada > 0 ? dividir(total - entrada, fi.parcelas, primeiro) : []

  function finalizar() {
    setErro(null)
    if ((forma === 'fiado' || condicional) && !fi.cliente.trim()) return setErro('Informe o nome da cliente.')
    if (vendedora && desc > Math.round(subtotal * vendedora.descontoMax) / 100 + 0.001) return setErro(`O seu desconto vai até ${brl(Math.round(subtotal * vendedora.descontoMax) / 100)} nesta venda. Para dar mais, fale com a dona da loja.`)
    if (forma === 'fiado' && !parcelas.length) return setErro('A entrada precisa ser menor que o total da venda.')
    if (condicional) {
      iniciar(async () => {
        const r: { erro?: string; numero?: number } = simular ? { numero: 17 } : await criarCondicional(carrinho.map((l) => ({ produto_id: l.p.id, quantidade: l.qtd, preco_unit: Number(l.p.preco) })), { cliente: fi.cliente, whatsapp: fi.whatsapp, volta })
        if (r.erro) return setErro(r.erro)
        setEstoque((m) => { const n = new Map(m); carrinho.forEach((l) => n.set(l.p.id, (n.get(l.p.id) ?? 0) - l.qtd)); return n })
        setFeito(null); setSaiu(r.numero ?? 0)
        setCarrinho([]); setBusca(''); setFi(FIADO_VAZIO); setForma('pix')
        buscaRef.current?.focus()
      })
      return
    }
    const dados: DadosFiado | undefined = forma === 'fiado' ? { ...fi, entrada, primeiro } : undefined
    iniciar(async () => {
      const r = simular
        ? { ok: true as const, id: '', numero: ++numeroSimulado.current, total }
        : vendedora?.vender ? await vendedora.vender(carrinho.map((l) => ({ produto_id: l.p.id, quantidade: l.qtd, preco_unit: Number(l.p.preco) })), forma, desc, canal)
        : await finalizarVenda(carrinho.map((l) => ({ produto_id: l.p.id, quantidade: l.qtd, preco_unit: Number(l.p.preco) })), forma, desc, canal, dados, quem || undefined)
      if ('erro' in r && r.erro) return setErro(r.erro)
      if ('ok' in r) {
        setEstoque((m) => { const n = new Map(m); carrinho.forEach((l) => n.set(l.p.id, (n.get(l.p.id) ?? 0) - l.qtd)); return n })
        setFeito({ id: r.id ?? '', numero: r.numero ?? 0, total: r.total ?? 0 })
        setComemora({ numero: r.numero ?? 0, total: r.total ?? 0 })
        window.setTimeout(() => setComemora(null), 1500)
        setCarrinho([]); setDesconto(''); setBusca(''); setQuem('')
        if (dados) { setFi(FIADO_VAZIO); setForma('pix') } // a próxima venda não sai fiado sem querer
        buscaRef.current?.focus()
      }
    })
  }

  if (!produtos.length && vendedora) return <div className="lv-card lv-vazio"><h3>A loja ainda não tem produtos</h3><p>Quando a dona cadastrar, eles aparecem aqui.</p></div>
  if (!produtos.length) {
    return (
      <div className="lv-card lv-vazio">
        <h3>Cadastre produtos para vender</h3>
        <p>A loja física usa o mesmo estoque do site.</p>
        <div className="lv-acoes"><Link href="/produtos/importar" className="lv-btn">Importar planilha</Link><Link href="/produtos/novo" className="lv-btn sec">Cadastrar produto</Link></div>
      </div>
    )
  }

  return (
    <div className="lv-pdv">
      {comemora && (
        <div className="lv-feito-fundo" role="status" aria-live="polite">
          <div className="lv-feito">
            <div className="lv-feito-check">
              <svg viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path pathLength={1} d="M5 12.5l4.5 4.5L19 7.5" /></svg>
            </div>
            <strong>Venda #{comemora.numero} registrada</strong>
            <span>{brl(comemora.total)} · estoque atualizado</span>
          </div>
        </div>
      )}
      <div>
        {lojaFisica && !caixaAberto && (
          <div className="lv-aviso" style={{ marginBottom: 12 }}>
            <span>O caixa está fechado. Dá para vender assim mesmo, mas abrir o caixa ajuda a conferir o dinheiro no fim do dia.</span>
            <Link href="/caixa" className="lv-btn sec pq">Abrir caixa</Link>
          </div>
        )}
        <div className="lv-pdv-busca">
          <input
            ref={buscaRef}
            className="lv-input grande"
            placeholder="Buscar produto ou passar o código de barras"
            value={busca}
            onChange={(e) => setBusca(e.target.value)}
            onKeyDown={aoEnter}
            aria-label="Buscar produto"
            disabled={!podeEditar}
          />
        </div>
        <div className="lv-pdv-res">
          {resultados.map((p) => {
            const d = disponivel(p)
            return (
              <button key={p.id} type="button" className={`lv-prod${noCarrinho(p.id) ? ' sel' : ''}`} onClick={() => adicionar(p)} disabled={!podeEditar || d <= 0}>
                {noCarrinho(p.id) > 0 && <em className="lv-prod-qtd" aria-label={`${noCarrinho(p.id)} na venda`}>{noCarrinho(p.id)}</em>}
                <strong>{p.nome}</strong>
                <span>{d <= 0 ? 'Sem estoque' : `${d} em estoque`}</span>
                <b>{Number(p.preco) > 0 ? brl(p.preco) : 'sem preço'}</b>
              </button>
            )
          })}
        </div>
        {busca && resultados.length === 0 && <p style={{ color: 'var(--dim)', marginTop: 12 }}>Nenhum produto encontrado.</p>}
      </div>

      <aside className="lv-card lv-carrinho" aria-label="Venda atual">
        <h2>Venda atual <small>{qtd(carrinho.reduce((s, l) => s + l.qtd, 0), 'item', 'itens')}</small></h2>
        {feito && (
          <div className="lv-msg ok lv-feito-msg">
            <span>Venda #{feito.numero} registrada · {brl(feito.total)}</span>
            <Link href={simular ? '/previa/recibo' : vendedora ? `/minhas-vendas/${feito.id}` : `/vendas/${feito.id}/recibo`} className="lv-btn sec pq"><Icone nome="imprimir" />Recibo</Link>
          </div>
        )}
        {saiu !== null && (
          <div className="lv-msg ok lv-feito-msg">
            <span>Condicional nº {saiu} registrada. As peças saíram do estoque.</span>
            <Link href={simular ? '/previa/condicional' : '/condicional'} className="lv-btn sec pq">Ver condicionais</Link>
          </div>
        )}
        {carrinho.length === 0 ? (
          <p style={{ color: 'var(--dim)', fontSize: 14, padding: '8px 0 14px' }}>Toque nos produtos para adicionar.</p>
        ) : (
          carrinho.map((l) => (
            <div key={l.p.id} className="lv-item">
              <strong>{l.p.nome}</strong>
              <span className="mono" style={{ textAlign: 'right' }}>{brl(l.qtd * Number(l.p.preco))}</span>
              <span className="lv-qtd">
                <button type="button" onClick={() => mudarQtd(l.p.id, -1)} aria-label="Menos">−</button>
                <span>{l.qtd}</span>
                <button type="button" onClick={() => mudarQtd(l.p.id, 1)} aria-label="Mais">+</button>
              </span>
              <span style={{ color: 'var(--dim)', fontSize: 13, textAlign: 'right' }}>{brl(l.p.preco)} un.</span>
            </div>
          ))
        )}
        {!condicional && !(vendedora && vendedora.descontoMax <= 0) && <div className="lv-campo" style={{ marginTop: 12 }}>
          <label htmlFor="desconto">Desconto (R$)</label>
          <input id="desconto" className="lv-input mono" inputMode="decimal" value={desconto} onChange={(e) => setDesconto(e.target.value)} placeholder="0,00" />
        </div>}
        <div className="lv-total pulo" key={pulo}><span>Total</span><strong>{brl(total)}</strong></div>
        {!condicional && <div className="lv-canal" role="radiogroup" aria-label="Onde vendeu">
          <span>Onde vendeu</span>
          {CANAIS_PDV.filter((c) => lojaFisica || c.id !== 'balcao').map((c) => (
            <button key={c.id} type="button" role="radio" aria-checked={canal === c.id} className={canal === c.id ? 'on' : ''} onClick={() => setCanal(c.id)}>{c.nome}</button>
          ))}
        </div>}
        <div className="lv-pagto" role="radiogroup" aria-label="Forma de pagamento">
          {FORMAS_PAGAMENTO.map((f) => (
            <button key={f.id} type="button" role="radio" aria-checked={forma === f.id} className={`lv-chip${forma === f.id ? ' on' : ''}`} onClick={() => setForma(f.id)}>{f.nome}</button>
          ))}
          {fiado && <button type="button" role="radio" aria-checked={forma === 'fiado'} className={`lv-chip${forma === 'fiado' ? ' on' : ''}`} onClick={() => setForma('fiado')}>Fiado</button>}
          {!vendedora && <button type="button" role="radio" aria-checked={condicional} className={`lv-chip${condicional ? ' on' : ''}`} onClick={() => setForma('condicional')} title="A cliente leva para provar e paga só o que ficar">Condicional</button>}
        </div>
        {!condicional && equipe.length > 0 && (
          <div className="lv-campo" style={{ marginBottom: 12 }}>
            <label htmlFor="quem">Quem vendeu</label>
            <select id="quem" value={quem} onChange={(e) => setQuem(e.target.value)}><option value="">Eu, sem comissão</option>{equipe.map((m) => <option key={m.id} value={m.id}>{m.nome}</option>)}</select>
          </div>
        )}
        {forma === 'fiado' && (
          <div className="lv-fiado-form" onChange={() => setErro(null)}>
            <div className="lv-campo larga"><label htmlFor="fi-cliente">Nome da cliente</label><input id="fi-cliente" className="lv-input" maxLength={80} value={fi.cliente} onChange={(e) => setFi({ ...fi, cliente: e.target.value })} /></div>
            <div className="lv-campo larga"><label htmlFor="fi-zap">WhatsApp (para lembrar do vencimento)</label><input id="fi-zap" className="lv-input" inputMode="tel" placeholder="(11) 90000-0000" value={fi.whatsapp} onChange={(e) => setFi({ ...fi, whatsapp: e.target.value })} /></div>
            <div className="lv-campo"><label htmlFor="fi-entrada">Entrada (R$)</label><input id="fi-entrada" className="lv-input mono" inputMode="decimal" placeholder="0,00" value={fi.entrada} onChange={(e) => setFi({ ...fi, entrada: e.target.value })} /></div>
            <div className="lv-campo"><label htmlFor="fi-forma">Entrada em</label><select id="fi-forma" value={fi.formaEntrada} disabled={!entrada} onChange={(e) => setFi({ ...fi, formaEntrada: e.target.value })}>{FORMAS_PAGAMENTO.map((f) => <option key={f.id} value={f.id}>{f.nome}</option>)}</select></div>
            <div className="lv-campo"><label htmlFor="fi-n">Parcelas</label><select id="fi-n" value={fi.parcelas} onChange={(e) => setFi({ ...fi, parcelas: Number(e.target.value) })}>{Array.from({ length: MAX_PARCELAS }, (_, i) => <option key={i} value={i + 1}>{i + 1}x</option>)}</select></div>
            <div className="lv-campo"><label htmlFor="fi-data">1º vencimento</label><input id="fi-data" className="lv-input" type="date" min={hojeBr()} value={primeiro} onChange={(e) => setFi({ ...fi, primeiro: e.target.value })} /></div>
            {parcelas.length > 0 && <p className="larga">{parcelas.length === 1 ? `${brl(parcelas[0].valor)} em ${diaBr(parcelas[0].vence)}` : `${parcelas.length} parcelas de ${brl(parcelas[parcelas.length - 1].valor)}${parcelas[0].valor !== parcelas[parcelas.length - 1].valor ? ` (a primeira de ${brl(parcelas[0].valor)})` : ''}, de ${diaBr(parcelas[0].vence)} a ${diaBr(parcelas[parcelas.length - 1].vence)}`}</p>}
          </div>
        )}
        {condicional && (
          <div className="lv-fiado-form" onChange={() => setErro(null)}>
            <div className="lv-campo larga"><label htmlFor="cd-cliente">Nome da cliente</label><input id="cd-cliente" className="lv-input" maxLength={80} value={fi.cliente} onChange={(e) => setFi({ ...fi, cliente: e.target.value })} /></div>
            <div className="lv-campo"><label htmlFor="cd-zap">WhatsApp</label><input id="cd-zap" className="lv-input" inputMode="tel" placeholder="(11) 90000-0000" value={fi.whatsapp} onChange={(e) => setFi({ ...fi, whatsapp: e.target.value })} /></div>
            <div className="lv-campo"><label htmlFor="cd-volta">Volta até</label><input id="cd-volta" className="lv-input" type="date" min={hojeBr()} value={volta} onChange={(e) => setVolta(e.target.value)} /></div>
            <p className="larga">Ela leva para provar. As peças saem do estoque agora e só viram venda quando ela decidir.</p>
          </div>
        )}
        {erro && <p className="lv-msg erro" role="alert" style={{ marginBottom: 10 }}>{erro}</p>}
        <button className="lv-btn grande cheio" disabled={!podeEditar || pendente || carrinho.length === 0} onClick={finalizar}>
          {pendente ? 'Registrando…' : condicional ? 'Registrar condicional' : `Finalizar venda · ${brl(total)}`}
        </button>
        {carrinho.length > 0 && <button className="lv-btn fant cheio" style={{ marginTop: 6 }} onClick={() => setCarrinho([])} disabled={pendente}>Limpar</button>}
      </aside>
    </div>
  )
}
