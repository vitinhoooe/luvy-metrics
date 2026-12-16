'use client'

import { useEffect, useRef } from 'react'
import './cena3d.css'

/*
  Fundo em camadas que se mexe com o mouse e com a rolagem (efeito 3D sem WebGL).
  Cada peça tem uma profundidade (--z): as da frente andam mais, as do fundo menos.
  No celular: menos peças, sem desfoque de vidro e só o movimento da rolagem.
  Todos os números são de exemplo (a legenda avisa).
*/

type Peca = { id: string; z: number; x: string; y: string; giro?: number; so?: 'grande'; el: React.ReactNode }

const Linha = () => (
  <svg viewBox="0 0 160 46" className="c3-linha" aria-hidden>
    <defs>
      <linearGradient id="c3-l" x1="0" x2="1"><stop offset="0" stopColor="#ff6fa3" /><stop offset="1" stopColor="#a78bfa" /></linearGradient>
      <linearGradient id="c3-a" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="rgba(255,111,163,.35)" /><stop offset="1" stopColor="rgba(255,111,163,0)" /></linearGradient>
    </defs>
    <path d="M0 38 L20 32 L40 34 L60 24 L80 27 L100 16 L120 19 L140 8 L160 6 L160 46 L0 46Z" fill="url(#c3-a)" />
    <path d="M0 38 L20 32 L40 34 L60 24 L80 27 L100 16 L120 19 L140 8 L160 6" fill="none" stroke="url(#c3-l)" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
)

const Barras = ({ v }: { v: number[] }) => (
  <div className="c3-barras" aria-hidden>{v.map((h, i) => <i key={i} style={{ height: `${h}%` }} />)}</div>
)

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

const PECAS: Peca[] = [
  // esquerda
  { id: 'vendas', z: .55, x: '4%', y: '14%', giro: -4, el: (
    <div className="c3-card c3-w260"><div className="c3-topo"><span>Vendas do mês</span><em>30 dias</em></div><b className="c3-num">R$ 8.430</b><span className="c3-sobe">▲ 12% no mês</span><Linha /></div>
  ) },
  { id: 'lucro', z: .85, x: '9%', y: '56%', giro: 3, el: (
    <div className="c3-card c3-w200"><div className="c3-topo"><span>Lucro de hoje</span></div><b className="c3-num">R$ 370</b><Barras v={[40, 55, 35, 70, 60, 85, 75]} /></div>
  ) },
  { id: 'insta', z: 1.2, x: '25%', y: '20%', giro: -10, so: 'grande', el: <div className="c3-ic"><IcInsta /></div> },
  { id: 'pix-ic', z: .35, x: '1%', y: '80%', giro: 8, so: 'grande', el: <div className="c3-ic peq"><IcPix /></div> },
  // direita
  { id: 'estoque', z: .6, x: '76%', y: '12%', giro: 4, el: (
    <div className="c3-card c3-w240"><div className="c3-topo"><span>Estoque</span><em className="alerta">3 acabando</em></div>
      <ul className="c3-lista">
        <li><span>Body renda · P</span><b>1</b></li><li><span>Camisola cetim · M</span><b>2</b></li><li><span>Conjunto rendado · G</span><b>1</b></li>
      </ul></div>
  ) },
  { id: 'pix', z: .95, x: '79%', y: '39%', giro: -3, el: (
    <div className="c3-card c3-w220 c3-linha-ic"><IcPix /><div><span className="c3-peq">Pix recebido · pedido #128</span><b>R$ 129,90</b><span className="c3-ok">● pago</span></div></div>
  ) },
  { id: 'whats', z: 1.25, x: '71%', y: '24%', giro: 10, so: 'grande', el: <div className="c3-ic"><IcWhats /></div> },
  { id: 'caixa-ic', z: .4, x: '93%', y: '84%', giro: -8, so: 'grande', el: <div className="c3-ic peq"><IcCaixa /></div> },
  // embaixo
  { id: 'chat', z: .75, x: '17%', y: '82%', giro: -2, so: 'grande', el: (
    <div className="c3-card c3-w240 c3-chat"><span className="c3-peq">Atendente virtual · 23h41</span><p className="ela">Tem a camisola de cetim no M?</p><p className="nos">Tem sim! Restam 2. Te mando o link com Pix 💗</p></div>
  ) },
  { id: 'celular', z: .7, x: '85%', y: '57%', giro: 6, so: 'grande', el: (
    <div className="c3-cel"><span className="c3-cel-nome">Sua loja</span><div className="c3-cel-grade">{['#f6c1d6', '#d9c4f2', '#f2d0c1', '#c9d8f5'].map((c, i) => <i key={i} style={{ background: c }} />)}</div><span className="c3-cel-btn">Comprar com Pix</span></div>
  ) },
]

export default function Cena3D({ variante = 'site', legenda = true }: { variante?: 'site' | 'login'; legenda?: boolean }) {
  const raiz = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const el = raiz.current
    if (!el) return
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const fino = window.matchMedia('(pointer: fine) and (min-width: 901px)').matches
    let mx = 0, my = 0, tx = 0, ty = 0, rol = 0, raf = 0

    const quadro = () => {
      raf = 0
      // aproxima devagar do alvo (movimento suave, sem tranco)
      tx += (mx - tx) * .08; ty += (my - ty) * .08
      el.style.setProperty('--px', tx.toFixed(4))
      el.style.setProperty('--py', ty.toFixed(4))
      el.style.setProperty('--rol', rol.toFixed(1))
      if (Math.abs(mx - tx) > .001 || Math.abs(my - ty) > .001) raf = requestAnimationFrame(quadro)
    }
    const pede = () => { if (!raf) raf = requestAnimationFrame(quadro) }
    const move = (e: PointerEvent) => { mx = e.clientX / innerWidth - .5; my = e.clientY / innerHeight - .5; pede() }
    const rola = () => { rol = Math.min(scrollY, innerHeight * 1.2); pede() }

    if (fino) addEventListener('pointermove', move, { passive: true })
    addEventListener('scroll', rola, { passive: true })
    rola()
    el.classList.add('vivo')
    return () => { removeEventListener('pointermove', move); removeEventListener('scroll', rola); cancelAnimationFrame(raf) }
  }, [])

  return (
    <div className={`c3 c3-${variante}`} ref={raiz} aria-hidden>
      <span className="c3-brilho a" /><span className="c3-brilho b" />
      <span className="c3-grade" />
      {PECAS.map((p) => (
        <div key={p.id} data-id={p.id} className={`c3-peca${p.so ? ' so-grande' : ''}`} style={{ '--z': p.z, left: p.x, top: p.y, '--giro': `${p.giro ?? 0}deg` } as React.CSSProperties}>
          <div className="c3-flutua" style={{ animationDelay: `${(p.z * .25).toFixed(2)}s, ${(1.6 + p.z * 2).toFixed(1)}s` }}>{p.el}</div>
        </div>
      ))}
      {legenda && <p className="c3-legenda">Telas ilustrativas, com dados de exemplo.</p>}
    </div>
  )
}
