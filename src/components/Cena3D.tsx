'use client'

import { useEffect, useRef, useState } from 'react'
import './cena3d.css'

/*
  Fundo 3D: dois painéis grandes inclinados para dentro (como uma tela curva),
  com números que mudam ao vivo, e ícones passando em profundidade.
  Mouse gira a cena; rolagem aproxima a cena (sensação de ir para a frente).
  Tudo é DADO DE EXEMPLO (a legenda avisa). No celular: versão leve.
*/

const brl = (n: number) => 'R$ ' + n.toLocaleString('pt-BR', { maximumFractionDigits: 0 })
const brl2 = (n: number) => 'R$ ' + n.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })

const PEDIDOS: [string, number, string][] = [
  ['Pix', 129.9, 'Camisola cetim · M'],
  ['Cartão', 219.8, 'Conjunto rendado · G'],
  ['Pix', 89.9, 'Body renda · P'],
  ['WhatsApp', 159.9, 'Robe de cetim · M'],
  ['Pix', 74.9, 'Calcinha fio · kit 3'],
]

/* ---------- ícones ---------- */
const IcWhats = () => (
  <svg viewBox="0 0 32 32" aria-hidden><circle cx="16" cy="16" r="16" fill="#25d366" /><path d="M9 23l1.2-3.6A7.5 7.5 0 1 1 13 22.3z" fill="none" stroke="#fff" strokeWidth="1.8" strokeLinejoin="round" /><path d="M13.3 12.6c.3 1.9 2.2 3.9 4.2 4.4l1-1 1.6.8c-.2 1-1 1.6-2 1.6-2.9-.3-5.6-3-5.9-5.9 0-1 .6-1.8 1.6-2l.8 1.6z" fill="#fff" /></svg>
)
const IcPix = () => (
  <svg viewBox="0 0 32 32" aria-hidden><rect width="32" height="32" rx="9" fill="#32bcad" /><path d="M16 7.5l8.5 8.5-8.5 8.5L7.5 16z" fill="none" stroke="#fff" strokeWidth="2.2" strokeLinejoin="round" /><path d="M12 16h8" stroke="#fff" strokeWidth="2.2" strokeLinecap="round" /></svg>
)
const IcInsta = () => (
  <svg viewBox="0 0 32 32" aria-hidden>
    <defs><radialGradient id="c3-ig" cx=".3" cy="1.05" r="1.2"><stop offset="0" stopColor="#ffd776" /><stop offset=".35" stopColor="#f3a554" /><stop offset=".6" stopColor="#e1306c" /><stop offset="1" stopColor="#7b3fc4" /></radialGradient></defs>
    <rect width="32" height="32" rx="9" fill="url(#c3-ig)" /><rect x="8" y="8" width="16" height="16" rx="5" fill="none" stroke="#fff" strokeWidth="2" /><circle cx="16" cy="16" r="3.8" fill="none" stroke="#fff" strokeWidth="2" /><circle cx="20.6" cy="11.4" r="1.2" fill="#fff" />
  </svg>
)
const IcCaixa = () => (
  <svg viewBox="0 0 32 32" aria-hidden><rect width="32" height="32" rx="9" fill="#5e2f88" /><path d="M9 12l7-3.5 7 3.5v8l-7 3.5-7-3.5z M9 12l7 3.5 7-3.5 M16 15.5v8" fill="none" stroke="#fff" strokeWidth="1.8" strokeLinejoin="round" /></svg>
)
const IcSacola = () => (
  <svg viewBox="0 0 32 32" aria-hidden><rect width="32" height="32" rx="9" fill="#e0457f" /><path d="M10 12h12l-1 11H11z" fill="none" stroke="#fff" strokeWidth="1.8" strokeLinejoin="round" /><path d="M13 12v-1.5a3 3 0 0 1 6 0V12" fill="none" stroke="#fff" strokeWidth="1.8" /></svg>
)
const IcGrafico = () => (
  <svg viewBox="0 0 32 32" aria-hidden><rect width="32" height="32" rx="9" fill="#1f1a2e" stroke="rgba(255,255,255,.2)" /><path d="M9 21l4.5-4.5 3.4 2.6 5.6-7" fill="none" stroke="#ff6fa3" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" /></svg>
)

const ICONES: { el: React.ReactNode; cls: string }[] = [
  { el: <IcInsta />, cls: 'v1' }, { el: <IcWhats />, cls: 'v2' }, { el: <IcPix />, cls: 'v3' },
  { el: <IcSacola />, cls: 'v4' }, { el: <IcCaixa />, cls: 'v5' }, { el: <IcGrafico />, cls: 'v6' },
]

/* ---------- gráfico de linha que se desenha ---------- */
function Grafico() {
  return (
    <svg viewBox="0 0 300 90" className="c3-graf" preserveAspectRatio="none" aria-hidden>
      <defs>
        <linearGradient id="c3-gf" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="rgba(255,111,163,.4)" /><stop offset="1" stopColor="rgba(255,111,163,0)" /></linearGradient>
      </defs>
      {[20, 45, 70].map((y) => <line key={y} x1="0" x2="300" y1={y} y2={y} stroke="rgba(255,255,255,.06)" />)}
      <path className="area" d="M0 72 L30 64 L60 68 L90 52 L120 56 L150 40 L180 44 L210 28 L240 32 L270 18 L300 12 L300 90 L0 90Z" fill="url(#c3-gf)" />
      <path className="l1" pathLength={1} d="M0 72 L30 64 L60 68 L90 52 L120 56 L150 40 L180 44 L210 28 L240 32 L270 18 L300 12" fill="none" stroke="#ff6fa3" strokeWidth="2.4" strokeLinejoin="round" strokeLinecap="round" />
      <path className="l2" d="M0 82 L30 78 L60 80 L90 70 L120 72 L150 62 L180 64 L210 54 L240 56 L270 46 L300 42" fill="none" stroke="#a78bfa" strokeWidth="2" strokeDasharray="4 4" strokeLinejoin="round" />
    </svg>
  )
}

/* ---------- relógio único "ao vivo": um intervalo para todos, só re-renderiza os números ---------- */
const ouvintes = new Set<(n: number) => void>()
let tique = 0, timer: ReturnType<typeof setInterval> | null = null, ligado = true
function liga() {
  if (timer || typeof window === 'undefined') return
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
  timer = setInterval(() => { if (!ligado || document.hidden) return; tique++; ouvintes.forEach((f) => f(tique)) }, 2400)
}
function useTique() {
  const [n, setN] = useState(tique)
  useEffect(() => { ouvintes.add(setN); liga(); return () => { ouvintes.delete(setN); if (!ouvintes.size && timer) { clearInterval(timer); timer = null } } }, [])
  return n
}
const BARRAS0 = [38, 52, 44, 61, 57, 72, 66, 80, 74, 88]
const sorteio = (i: number) => 40 + ((i * 37) % 55)

function PedidosHoje() { const n = useTique(); return <b className="c3-num pisca" key={n}>{14 + (n % 27)}</b> }
function Faturamento() {
  const n = useTique()
  let f = 52431; for (let i = 1; i <= n % 45; i++) f += PEDIDOS[i % PEDIDOS.length][1]
  return <b className="c3-num grande pisca" key={n}>{brl(Math.round(f))}</b>
}
function Barras() {
  const n = useTique()
  const v = Array.from({ length: 10 }, (_, k) => { const j = n + k; return j < 10 ? BARRAS0[j] : sorteio(j) })
  return <div className="c3-barras">{v.map((h, i) => <i key={i} style={{ transform: `scaleY(${h / 100})` }} />)}</div>
}
function Meta() {
  const m = 72 + (useTique() % 25)
  return (
    <div className="c3-card c3-meta">
      <svg viewBox="0 0 42 42" aria-hidden><circle cx="21" cy="21" r="16" fill="none" stroke="rgba(255,255,255,.1)" strokeWidth="5" />
        <circle cx="21" cy="21" r="16" fill="none" stroke="url(#c3-dn)" strokeWidth="5" strokeLinecap="round" strokeDasharray={`${(m / 100) * 100.5} 100.5`} transform="rotate(-90 21 21)" />
        <defs><linearGradient id="c3-dn"><stop offset="0" stopColor="#ff6fa3" /><stop offset="1" stopColor="#a78bfa" /></linearGradient></defs></svg>
      <div><span className="c3-peq">Meta do mês</span><b>{m}%</b></div>
    </div>
  )
}
function NovoPedido() {
  const n = useTique(); const p = PEDIDOS[n % PEDIDOS.length]
  return (
    <div className="c3-card largo c3-toast" key={n}>
      <IcPix /><div><span className="c3-peq">Novo pedido · {p[0]}</span><b>{brl2(p[1])}</b><span className="c3-peq">{p[2]}</span></div><span className="c3-ok">pago</span>
    </div>
  )
}

const CANAIS: [string, number][] = [['Loja física', 41], ['Site com Pix', 27], ['WhatsApp', 19], ['Instagram', 13]]

export default function Cena3D({ variante = 'site', legenda = true }: { variante?: 'site' | 'login'; legenda?: boolean }) {
  const raiz = useRef<HTMLDivElement>(null)
  const palco = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const el = raiz.current, pc = palco.current
    if (!el || !pc) return
    // fora da tela: para tudo (animações e números)
    const io = new IntersectionObserver(([e]) => { ligado = e.isIntersecting; el.classList.toggle('parado', !e.isIntersecting) })
    io.observe(el)
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return () => io.disconnect()
    const fino = window.matchMedia('(pointer: fine) and (min-width: 901px)').matches
    const celular = !window.matchMedia('(min-width: 901px)').matches
    let mx = 0, my = 0, tx = 0, ty = 0, rol = 0, rr = 0, raf = 0
    // escreve o transform direto no palco (sem variáveis CSS: não recalcula o estilo da página toda)
    const quadro = () => {
      raf = 0
      tx += (mx - tx) * .09; ty += (my - ty) * .09; rr += (rol - rr) * .2
      pc.style.transform = celular
        ? `translate3d(0,0,${(rr * 120).toFixed(1)}px)`
        : `translate3d(0,0,${(rr * 220).toFixed(1)}px) rotateY(${(tx * 9).toFixed(3)}deg) rotateX(${(ty * -6).toFixed(3)}deg)`
      if (Math.abs(mx - tx) > .0005 || Math.abs(my - ty) > .0005 || Math.abs(rol - rr) > .001) raf = requestAnimationFrame(quadro)
    }
    const pede = () => { if (!raf) raf = requestAnimationFrame(quadro) }
    const move = (e: PointerEvent) => { mx = e.clientX / innerWidth - .5; my = e.clientY / innerHeight - .5; pede() }
    const rola = () => { rol = Math.min(1, scrollY / innerHeight); pede() }
    if (fino) addEventListener('pointermove', move, { passive: true })
    // no celular a cena não acompanha a rolagem (mais leve)
    if (!celular) { addEventListener('scroll', rola, { passive: true }); rola() }
    return () => { io.disconnect(); removeEventListener('pointermove', move); removeEventListener('scroll', rola); cancelAnimationFrame(raf) }
  }, [])

  return (
    <div className={`c3 c3-${variante}`} ref={raiz}>
      <div className="c3-fundo" aria-hidden>
        <span className="c3-brilho a" /><span className="c3-brilho b" /><span className="c3-brilho c" />
        <span className="c3-chao" />
      </div>

      <div className="c3-palco" ref={palco} aria-hidden>
        {/* painel da esquerda */}
        <div className="c3-parede esq">
          <div className="c3-card largo">
            <div className="c3-topo"><span>Faturamento × Lucro</span><em>30 dias</em></div>
            <Grafico />
          </div>
          <div className="c3-card">
            <div className="c3-topo"><span>Ticket médio</span></div>
            <b className="c3-num">R$ 92,40</b><span className="c3-sobe">▲ 6% no mês</span>
          </div>
          <div className="c3-card">
            <div className="c3-topo"><span>Pedidos hoje</span></div>
            <PedidosHoje /><span className="c3-sobe">● ao vivo</span>
          </div>
          <div className="c3-card largo">
            <div className="c3-topo"><span>Vendas por dia</span><em>últimos 10 dias</em></div>
            <Barras />
          </div>
        </div>

        {/* painel da direita */}
        <div className="c3-parede dir">
          <div className="c3-card largo destaque">
            <div className="c3-topo"><span>Faturamento do mês</span><em className="vivo">● ao vivo</em></div>
            <Faturamento /><span className="c3-sobe">▲ 18% no mês</span>
          </div>
          <div className="c3-card largo">
            <div className="c3-topo"><span>Canais de venda</span><em>mês</em></div>
            <ul className="c3-canais">
              {CANAIS.map(([n, v]) => <li key={n}><span>{n}</span><i><b style={{ width: `${v * 2.2}%` }} /></i><em>{v}%</em></li>)}
            </ul>
          </div>
          <Meta />
          <div className="c3-card">
            <div className="c3-topo"><span>Estoque</span><em className="alerta">3 acabando</em></div>
            <ul className="c3-lista"><li><span>Body renda · P</span><b>1</b></li><li><span>Camisola · M</span><b>2</b></li></ul>
          </div>
          <NovoPedido />
        </div>

        {/* ícones passando em profundidade */}
        {ICONES.map((ic) => <div key={ic.cls} className={`c3-voa ${ic.cls}`}><div className="c3-ic">{ic.el}</div></div>)}
      </div>

      {legenda && <p className="c3-legenda">Telas ilustrativas, com dados de exemplo.</p>}
    </div>
  )
}
