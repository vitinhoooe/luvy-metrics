'use client'

import { useEffect, useRef, useState } from 'react'
import VideoReal from './VideoReal'
import Cena3D from '@/components/Cena3D'
import './mosaik.css'

const SIGNUP_URL = '/criar-conta'
// links de pagamento da Stripe (aparecem só quando configurados): quem já decidiu assina direto
const ASSINAR: Record<string, string | undefined> = {
  Revendedora: process.env.NEXT_PUBLIC_STRIPE_LINK_REVENDEDORA ?? 'https://buy.stripe.com/eVq4gB3Xj9aCbJugOf0x203', // link público do Payment Link (R$ 67/mês)
  Starter: process.env.NEXT_PUBLIC_STRIPE_LINK_STARTER,
  Pro: process.env.NEXT_PUBLIC_STRIPE_LINK_PRO,
  Business: process.env.NEXT_PUBLIC_STRIPE_LINK_BUSINESS,
}
// WhatsApp e Instagram de suporte: aparecem só quando configurados (variáveis de ambiente)
const WPP = (process.env.NEXT_PUBLIC_WPP_SUPORTE ?? '').replace(/\D/g, '')
const WHATSAPP = WPP ? `https://wa.me/${WPP.startsWith('55') ? WPP : '55' + WPP}` : null
const INSTAGRAM = (process.env.NEXT_PUBLIC_INSTAGRAM ?? '').replace(/^@/, '') || null

const semMovimento = () =>
  typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches
const desktop = () => typeof window !== 'undefined' && window.matchMedia('(min-width: 901px)').matches

/* ---------- ícones ---------- */
const P: Record<string, React.ReactNode> = {
  seta: <path d="M5 12h13M13 6l6 6-6 6" />,
  tendencia: <><path d="M3 17l6-6 4 4 8-8" /><path d="M15 7h6v6" /></>,
  calc: <><rect x="5" y="3" width="14" height="18" rx="2.5" /><path d="M8.5 7.5h7M8.5 12h.01M12 12h.01M15.5 12h.01M8.5 16h.01M12 16h.01M15.5 16h.01" /></>,
  comparar: <><path d="M7 4v16M17 4v16" /><path d="M3 8l4-4 4 4M13 16l4 4 4-4" /></>,
  pino: <><path d="M12 21s7-6.2 7-11.5A7 7 0 0 0 5 9.5C5 14.8 12 21 12 21z" /><circle cx="12" cy="9.5" r="2.5" /></>,
  busca: <><circle cx="11" cy="11" r="6.5" /><path d="M20 20l-4-4" /></>,
  sino: <><path d="M6 16V11a6 6 0 1 1 12 0v5l1.5 2h-15z" /><path d="M10 20.5a2 2 0 0 0 4 0" /></>,
  cadeado: <><rect x="5" y="11" width="14" height="10" rx="2.5" /><path d="M8 11V8a4 4 0 0 1 8 0v3" /></>,
  insta: <><rect x="4" y="4" width="16" height="16" rx="5" /><circle cx="12" cy="12" r="3.6" /><path d="M16.8 7.2h.01" /></>,
  chat: <><path d="M4 12a8 8 0 1 1 3.3 6.5L4 20l1.4-3.4A8 8 0 0 1 4 12z" /></>,
  caixa: <><path d="M4 8l8-4 8 4v8l-8 4-8-4z" /><path d="M4 8l8 4 8-4M12 12v8" /></>,
  loja: <><path d="M4 9l1.5-5h13L20 9" /><path d="M4 9a2.7 2.7 0 0 0 5.3 0 2.7 2.7 0 0 0 5.4 0A2.7 2.7 0 0 0 20 9" /><path d="M5.5 11.5V20h13v-8.5" /></>,
  cartao: <><rect x="3" y="6" width="18" height="13" rx="2.5" /><path d="M3 10.5h18M7 15h4" /></>,
  entrega: <><path d="M3 7h11v9H3zM14 10h4l3 3v3h-7" /><circle cx="7" cy="17.5" r="1.8" /><circle cx="17.5" cy="17.5" r="1.8" /></>,
  grafico: <><path d="M4 20V4M4 20h16" /><rect x="7.5" y="11" width="3" height="6" rx=".8" /><rect x="12.5" y="7" width="3" height="10" rx=".8" /><rect x="17" y="13" width="2.5" height="4" rx=".8" /></>,
  planilha: <><rect x="4" y="3" width="16" height="18" rx="2.5" /><path d="M4 9h16M4 15h16M10 3v18" /></>,
  play: <><circle cx="12" cy="12" r="9" /><path d="M10 8.5v7l6-3.5z" /></>,
  relogio: <><circle cx="12" cy="12" r="8.5" /><path d="M12 7.5V12l3 2" /></>,
  pessoas: <><circle cx="9" cy="9" r="3.2" /><path d="M3.5 19a5.5 5.5 0 0 1 11 0" /><path d="M15.5 6.2a3 3 0 0 1 0 5.6M17.5 19a5.5 5.5 0 0 0-2.4-4.5" /></>,
}
const I = ({ n, s = 20 }: { n: string; s?: number }) => (
  <svg width={s} height={s} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden>{P[n]}</svg>
)

/* ---------- marca ---------- */
function Marca({ size = 28, claro = true }: { size?: number; claro?: boolean }) {
  const c = claro ? '#f4f4f4' : '#0d0d0f'
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" aria-hidden>
      <path d="M8 6v19h18" stroke={c} strokeWidth="2.6" fill="none" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M11.5 20l4.5-4.5 3.4 2.6 5.6-7" stroke={c} strokeWidth="2.4" fill="none" strokeLinecap="round" strokeLinejoin="round" />
      <circle cx="25" cy="11.1" r="2.4" fill={c} />
    </svg>
  )
}
function Logo({ claro = true }: { claro?: boolean }) {
  return <span className={`mk-logo ${claro ? '' : 'dark'}`}><Marca size={26} claro={claro} /> LuvyMetrics</span>
}

/** A marca em "metal": camadas empilhadas em 3D (sem WebGL), gira com o scroll. */
function MarcaMetal() {
  const camadas = 14
  return (
    <div className="mk-metal">
      <svg width="0" height="0" style={{ position: 'absolute' }} aria-hidden>
        <defs>
          <linearGradient id="mk-face" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#ffffff" /><stop offset=".28" stopColor="#c9c9ce" /><stop offset=".5" stopColor="#f2f2f4" />
            <stop offset=".72" stopColor="#8d8d93" /><stop offset="1" stopColor="#d7d7db" />
          </linearGradient>
        </defs>
      </svg>
      {Array.from({ length: camadas }, (_, i) => {
        const frente = i === camadas - 1
        const tom = 40 + Math.round((i / camadas) * 60)
        const cor = frente ? 'url(#mk-face)' : `rgb(${tom},${tom},${tom + 4})`
        return (
          <svg key={i} className="mk-metal-layer" viewBox="0 0 32 32" style={{ transform: `translateZ(${(i - camadas / 2) * 3}px)` }} aria-hidden>
            <path d="M8 6v19h18" stroke={cor} strokeWidth="3.4" fill="none" strokeLinecap="round" strokeLinejoin="round" />
            <path d="M11.5 20l4.5-4.5 3.4 2.6 5.6-7" stroke={cor} strokeWidth="3.1" fill="none" strokeLinecap="round" strokeLinejoin="round" />
            <circle cx="25" cy="11.1" r="3" fill={cor} />
          </svg>
        )
      })}
    </div>
  )
}

function BtnClaro({ href, children }: { href: string; children: React.ReactNode }) {
  return <a href={href} className="mk-btn-light"><span>{children}</span><i><I n="seta" s={16} /></i></a>
}
function BtnVidro({ href, children }: { href: string; children: React.ReactNode }) {
  return <a href={href} className="mk-btn-glass glass">{children}</a>
}

/* ---------- conteúdo ---------- */
// as tarefas que o Luvy tira do dia da lojista (o que ela para de fazer, sem prometer horas)
const TAREFAS: [string, string][] = [
  ['Conferir Pix pedido por pedido', 'Com o Mercado Pago, o pedido vira “pago” sozinho. Sem ele, o extrato confirma todos de uma vez.'],
  ['Vender no site o que já acabou na loja', 'Estoque único: vendeu na loja, some do site na mesma hora.'],
  ['Perder a cliente que chamou às 23h', 'A atendente virtual responde de madrugada, só com o que tem em estoque.'],
  ['Contar no olho o que repor', 'A lista de compras sai pronta, separada por fornecedor.'],
  ['Mandar o status do pedido um por um', 'Um toque avisa a cliente no WhatsApp. Rastreio colado em lote.'],
  ['Adivinhar o que vende mais no fim do ano', 'O histórico mostra o que saiu em cada época, e os dias e horários de pico.'],
]
// telas reais do software (dados de exemplo)
const TELAS: [string, string, string][] = [
  ['hoje', 'Hoje', 'Quanto vendeu, quanto lucrou e o que precisa de você.'],
  ['vender', 'Venda na loja', 'Toca no produto, escolhe o Pix, pronto. O estoque baixa na hora.'],
  ['pedidos', 'Pedidos do site', 'Do Pix à entrega, com prazo de cada etapa e aviso para a cliente.'],
  ['repor', 'Estoque inteligente', 'O que comprar e o que pôr em promoção, pela sua venda real.'],
  ['historico', 'Histórico de vendas', 'Semana, mês e ano comparados, os dias e horários que mais vendem e o que sai em cada época.'],
  ['loja', 'Sua vitrine online', 'Seu logo, sua cor, fotos dos produtos e frete para todo o Brasil.'],
]
const PASSOS = [
  ['01', 'Importe sua planilha', 'Seu estoque entra em minutos. A IA entende suas colunas.'],
  ['02', 'Venda na loja e no site', 'Um estoque só. Esgotou num lugar, sai de todos.'],
  ['03', 'Veja o lucro de cada venda', 'Preço menos o custo do produto, no dia em que a venda acontece.'],
  ['04', 'Reponha o que mais vende', 'O histórico mostra o que sai em cada época. O alerta avisa antes de faltar.'],
]

const ANTES_DEPOIS: [string, string, string][] = [
  ['Seu tempo', 'Pulando entre planilha, caderno, calculadora e WhatsApp o dia todo', 'Tudo numa tela só: o Luvy faz a conta e te avisa'],
  ['Receber do site', 'Comprovante no WhatsApp e conferência no banco, um por um', 'Pix ou cartão pelo Mercado Pago, confirmado sozinho e direto na sua conta'],
  ['Vender o que não tem', 'Vende no site o que já saiu na loja', 'Estoque único: esgotou, sai de todo lugar'],
  ['O preço de venda', 'Copiado do concorrente', 'Calculado com custo, frete, taxa do canal e a sua margem'],
  ['O lucro de verdade', 'Você só descobre no fim do mês, se descobrir', 'Lucro de cada venda, no dia em que ela acontece'],
  ['O seu site', 'Pagar webdesigner ou depender só de marketplace', 'Site pronto, sem comissão, com atendente IA'],
  ['O que mais vende', 'Na memória e no achismo', 'Dias, horários e épocas que mais vendem, mês a mês'],
  ['O caixa do dia', 'Conta de cabeça e diferença na gaveta', 'Fechamento que mostra se sobrou ou faltou'],
]

const PLANOS = [
  {
    nome: 'Revendedora', para: 'Para quem revende pelo WhatsApp e pelo Instagram.', preco: '67', periodo: '/mês', dia: 'R$ 2,23', nota: 'Até 200 produtos. Cobrado por mês, sem fidelidade.',
    cta: 'Testar grátis', itens: ['Vitrine com seu link: manda um link em vez de 50 fotos', 'Pix e cartão pelo Mercado Pago da sua conta, sem comissão por venda', 'Estoque de até 200 produtos', 'Clientes: quem compra mais e quantas vezes', 'Preço e lucro de cada peça'],
    sem: 'Sem caixa de loja física e sem atendente IA', destaque: false, selo: 'Novo',
  },
  {
    nome: 'Starter', para: 'Para controlar estoque, caixa e preço da loja.', preco: '97', periodo: '/mês', dia: 'R$ 3,23', nota: 'Cobrado por mês, sem fidelidade.',
    cta: 'Testar o Starter', itens: ['Estoque e catálogo sem limite de produtos', 'PDV da loja e caixa do dia', 'Acesso para a vendedora, com comissão por venda', 'Importação de planilha com IA', 'Calculadora de preço por canal (loja, maquininha, site e marketplaces)', 'Lucro real de cada venda', 'Histórico de vendas: mês a mês, dias e horários de pico'],
    sem: 'Sem site próprio e sem atendente IA', destaque: false, selo: '',
  },
  {
    nome: 'Pro', para: 'Para vender na loja e na internet sem perder o controle.', preco: '197', depois: '297', periodo: '/mês', dia: 'R$ 6,57',
    nota: 'Preço de lançamento garantido por 12 meses. Sem fidelidade.',
    cta: 'Testar o Pro grátis', itens: ['Tudo do Starter', 'Seu site próprio com logo, fotos e frete para todo o Brasil, sem comissão por venda', 'Atendente IA 24h que só oferece o que tem em estoque (até 500 conversas por mês)', 'Pix e cartão pelo Mercado Pago da sua conta, com o pedido confirmado sozinho', 'Estoque inteligente: o que repor e o que pôr em promoção', 'Clientes e fornecedores'],
    sem: '', destaque: true, selo: 'Preço de lançamento',
  },
  {
    nome: 'Business', para: 'Para quem já decidiu: 1 ano de Pro pagando menos.', preco: '1.970', periodo: '/ano', dia: 'R$ 5,40', nota: 'Equivale a R$ 164 por mês. 2 meses grátis.',
    cta: 'Quero o anual', itens: ['Tudo do Pro, por 1 ano', '2 meses grátis em relação ao Pro mensal','Cobrado 1 vez por ano, com renovação automática'],
    sem: '', destaque: false, selo: '2 meses grátis',
  },
]

// tudo que o Luvy entrega hoje (só o que já funciona), agrupado pelo que a lojista faz no dia
const GRUPOS: { g: string; itens: { icone: string; t: string; x: string }[] }[] = [
  { g: 'Vender e atender', itens: [
    { icone: 'caixa', t: 'Estoque único', x: 'Um cadastro só para a loja física e o site. Vendeu, baixou na hora nos dois.' },
    { icone: 'loja', t: 'Seu site próprio', x: 'Sua loja online com seu logo, sua cor e fotos dos produtos, com aviso de maioridade. Frete por região para todo o Brasil e sem comissão por venda.' },
    { icone: 'cartao', t: 'Pix e cartão no seu site', x: 'Conecte o seu Mercado Pago: a cliente paga com Pix ou cartão, o dinheiro cai na sua conta e o pedido vira “pago” sozinho.' },
    { icone: 'chat', t: 'Atendente IA 24h', x: 'Responde suas clientes de madrugada, só oferece o que tem em estoque e coloca na sacola.' },
    { icone: 'entrega', t: 'Pedidos até a entrega', x: 'Aviso com som a cada pedido, prazos com alerta de atraso e rastreio colado de uma vez.' },
    { icone: 'cadeado', t: 'Caixa que fecha', x: 'Abre com o troco, mostra quanto deve ter na gaveta e se sobrou ou faltou.' },
  ] },
  { g: 'Controlar e repor', itens: [
    { icone: 'calc', t: 'Lucro real de cada venda', x: 'Preço menos o custo do produto. Você vê o lucro do dia, não só o faturamento.' },
    { icone: 'comparar', t: 'Preço certo em cada canal', x: 'A calculadora soma custo, frete, imposto e a taxa da maquininha, do site, do Mercado Livre ou da Shopee.' },
    { icone: 'sino', t: 'Alerta antes de faltar', x: 'Estoque baixo e produto esgotado aparecem assim que acontecem.' },
    { icone: 'tendencia', t: 'O que repor', x: 'Quanto comprar de cada produto antes de acabar, pela sua venda real. Lista pronta para o fornecedor.' },
    { icone: 'relogio', t: 'Dinheiro parado vira promoção', x: 'Veja o que está encalhado e coloque em promoção na vitrine com um clique.' },
    { icone: 'pessoas', t: 'Fornecedores do nicho', x: 'Contatos oficiais de distribuidoras e fabricantes, e os seus fornecedores com prazo e pedido mínimo.' },
  ] },
  { g: 'Entender e começar', itens: [
    { icone: 'grafico', t: 'Histórico de vendas', x: 'Hoje, semana, mês e ano comparados com o período anterior, os dias e horários de pico e o que vende mais em cada época do ano.' },
    { icone: 'planilha', t: 'Sua planilha em minutos', x: 'Arraste o Excel. A IA entende as colunas e você confere antes de importar.' },
    { icone: 'play', t: 'Central de Ajuda', x: 'Dentro do software, com passo a passo de cada tela e vídeo da loja online pronta. Sem depender de ninguém para configurar.' },
  ] },
]

const FAQ = [
  ['Vendo mais pela internet. Serve pra mim?', 'Se você vende pelo seu site, pelo WhatsApp ou pelo Instagram, serve desde o primeiro dia: o site próprio do Luvy usa o mesmo estoque da sua loja física, e o link vai na bio e no status. Se a maior parte das suas vendas vem do Mercado Livre ou de outra plataforma, o Luvy não puxa esses pedidos sozinho: dá para importar por planilha.'],
  ['Como recebo o dinheiro das vendas do site?', 'Direto na sua conta. Conectando o seu Mercado Pago, a cliente paga com Pix ou cartão e o pedido vira “pago” sozinho. Ou pela sua chave Pix, conferida pelo extrato. O LuvyMetrics não segura o seu dinheiro e não cobra taxa por venda. As taxas do Mercado Pago são as do seu contrato com eles.'],
  ['Vocês fazem o site da minha loja?', 'O site já vem no Pro. Sua loja online usa o mesmo estoque da loja física e vem com seu logo, sua cor e as fotos dos produtos, aviso de maioridade, frete para todo o Brasil e Pix ou cartão pelo Mercado Pago, sem comissão por venda. Você deixa tudo pronto em 6 passos, com tutorial e vídeo.'],
  ['Como funciona a atendente IA?', 'Ela conversa com suas clientes na vitrine, 24 horas. Só fala dos produtos que você tem em estoque, ajuda a escolher, coloca na sacola e passa para você no WhatsApp quando é troca, reclamação ou pedido já feito. Ela se apresenta como atendente virtual, nunca como pessoa. Nos planos Pro e Business são até 500 conversas por mês, com até 10 perguntas cada. Quando passa disso, a cliente é levada para o seu WhatsApp.'],
  ['Quanto vou vender a mais?', 'Depende da sua loja, e a gente não promete número. O que entregamos é controle: você vai saber todo dia o que vendeu, quanto lucrou, o que está acabando e o que está parado.'],
  ['Não manjo de tecnologia. Vou conseguir usar?', 'Se você usa o WhatsApp, usa o LuvyMetrics. Arraste sua planilha e o estoque entra sozinho. Vender na loja é tocar no produto e finalizar. E dentro do software tem a Central de Ajuda, com o passo a passo de cada tela.'],
  ['Quanto tempo leva para começar?', 'Se você já tem planilha de estoque, dá para começar no mesmo dia: arraste o arquivo, confira as colunas e pronto. Dá também para importar as vendas antigas, para o “O que repor” funcionar desde o primeiro dia.'],
  ['Já uso planilha. Qual a diferença?', 'A planilha não baixa o estoque quando você vende, não calcula a taxa de cada canal e não avisa quando algo está acabando. O LuvyMetrics faz tudo isso, e você importa a sua planilha no primeiro dia.'],
  ['Por que o Pro está R$ 197?', 'É o preço de lançamento para quem entra agora. Quem assina no lançamento paga R$ 197 por 12 meses, mesmo que o preço suba depois para R$ 297.'],
  ['Preciso de cartão para testar?', 'Não. São 7 dias com tudo liberado. Se não fizer sentido para a sua loja, é só não assinar.'],
  ['E se eu quiser cancelar?', 'No Revendedora, no Starter e no Pro não tem fidelidade: você cancela quando quiser e baixa seus produtos, vendas e clientes em planilha. O Business é anual: paga uma vez e usa o ano inteiro, com 2 meses grátis.'],
]

const brlCalc = (n: number) => n.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })

/** A conta do tempo, feita com os números da própria lojista (não é promessa do Luvy). */
function CalcTempo() {
  const [planilha, setPlanilha] = useState(40)
  const [pix, setPix] = useState(30)
  const [duvidas, setDuvidas] = useState(30)
  const [hora, setHora] = useState(25)
  const horasMes = ((planilha + pix + duvidas) * 30) / 60
  const controle = (rotulo: string, v: number, set: (n: number) => void) => (
    <label>
      <span>{rotulo}</span>
      <b>{v} min por dia</b>
      <input type="range" min={0} max={180} step={5} value={v} onChange={e => set(Number(e.target.value))} aria-label={rotulo} />
    </label>
  )
  return (
    <div className="mk-calc reveal">
      <div className="mk-calc-in">
        {controle('Atualizando planilha, estoque e caderno', planilha, setPlanilha)}
        {controle('Conferindo Pix e status de pedido', pix, setPix)}
        {controle('Respondendo dúvida de produto no direct e no WhatsApp', duvidas, setDuvidas)}
        <label>
          <span>Quanto vale 1 hora do seu trabalho?</span>
          <b>R$ {hora}</b>
          <input type="range" min={10} max={200} step={5} value={hora} onChange={e => setHora(Number(e.target.value))} aria-label="Valor da sua hora" />
        </label>
      </div>
      <div className="mk-calc-out">
        <p className="mk-calc-n"><strong>{horasMes.toLocaleString('pt-BR', { maximumFractionDigits: 1 })} h</strong> por mês</p>
        <p>É o tempo que essas tarefas te tomam hoje. No valor da sua hora, são <b>R$ {Math.round(horasMes * hora).toLocaleString('pt-BR')}</b> por mês fazendo controle em vez de vender.</p>
        <p className="mk-calc-cmp">O Pro custa <b>R$ 6,57 por dia</b>. É esse tempo que o LuvyMetrics foi feito para devolver. Os números acima são os seus: mexa nos controles.</p>
      </div>
    </div>
  )
}

// capítulos do tour (segundos no vídeo)
const CAPITULOS: [string, number][] = [
  ['Painel do dia', 4], ['Venda na loja', 12.5], ['Vitrine online', 21], ['Produtos', 29.5], ['Pedidos do site', 35.5],
  ['Estoque inteligente', 44], ['Histórico de vendas', 52.5], ['Atendente IA', 66], ['Primeiro dia', 72],
]
const irPara = (t: number) => window.dispatchEvent(new CustomEvent('luvy-video-play', { detail: { t } }))

const tocarVideo = (e: React.MouseEvent) => {
  e.preventDefault()
  document.getElementById('video')?.scrollIntoView({ behavior: 'smooth', block: 'center' })
  setTimeout(() => window.dispatchEvent(new Event('luvy-video-play')), 650)
}

export default function LandingMosaik({ fundo3d = false, indicacao }: { fundo3d?: boolean; indicacao?: string } = {}) {
  const raiz = useRef<HTMLDivElement>(null)
  const metal = useRef<HTMLDivElement>(null)
  const why = useRef<HTMLElement>(null)
  const ghost = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const html = document.documentElement
    html.classList.add('mk-page')
    const reduz = semMovimento()

    // reveal: um observer para a página toda
    const io = new IntersectionObserver(es => es.forEach(e => {
      if (!e.isIntersecting) return
      e.target.classList.add('in')
      io.unobserve(e.target)
      if (e.target.hasAttribute('data-count')) contar(e.target as HTMLElement)
    }), { threshold: 0, rootMargin: '0px 0px -10% 0px' })
    raiz.current!.querySelectorAll('.reveal, [data-count]').forEach(el => io.observe(el))
    // rede de segurança para scroll muito rápido
    let rede = 0
    const onScrollRede = () => {
      clearTimeout(rede)
      rede = window.setTimeout(() => {
        raiz.current?.querySelectorAll('.reveal:not(.in)').forEach(el => {
          if (el.getBoundingClientRect().top < window.innerHeight) {
            el.classList.add('in'); io.unobserve(el)
            if (el.hasAttribute('data-count')) contar(el as HTMLElement)
          }
        })
      }, 180)
    }
    window.addEventListener('scroll', onScrollRede, { passive: true })

    // números que contam
    function contar(el: HTMLElement) {
      const alvo = Number(el.dataset.count)
      const alvoEl = el.querySelector('b')!
      if (reduz) { alvoEl.textContent = String(alvo); return }
      const t0 = performance.now()
      const tick = (t: number) => {
        const p = Math.min(1, (t - t0) / 1200)
        alvoEl.textContent = String(Math.round(alvo * (1 - Math.pow(1 - p, 3))))
        if (p < 1) requestAnimationFrame(tick)
      }
      requestAnimationFrame(tick)
    }

    // medidas só na montagem e no resize
    let topoWhy = 0, altWhy = 0
    const medir = () => {
      if (why.current) { topoWhy = why.current.getBoundingClientRect().top + window.scrollY; altWhy = why.current.offsetHeight }
    }
    medir()
    window.addEventListener('resize', medir)

    let raf = 0
    const quadro = () => {
      raf = 0
      if (reduz) return
      const y = window.scrollY, vh = window.innerHeight
      const grande = desktop()
      const p = grande ? Math.min(1, Math.max(0, y / vh)) : 0
      const e = p < .5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2
      metal.current?.style.setProperty('--spin', `${(e * 0.7 * 360).toFixed(2)}deg`)
      if (grande && ghost.current && altWhy) {
        const q = Math.max(-.5, Math.min(.5, (y + vh / 2 - (topoWhy + altWhy / 2)) / (altWhy + vh)))
        ghost.current.style.transform = `translateY(calc(-42% + ${(q * 300).toFixed(1)}px)) rotate(${(q * 8).toFixed(2)}deg) scale(${(1 + q * .14).toFixed(3)})`
      }
    }
    const onScroll = () => { if (!raf) raf = requestAnimationFrame(quadro) }
    window.addEventListener('scroll', onScroll, { passive: true })
    quadro()

    // inclinação + luz do cursor no mockup e nos números (variáveis CSS, sem estado)
    const tiraTilt: (() => void)[] = []
    if (!reduz && window.matchMedia('(pointer: fine) and (min-width: 901px)').matches) {
      const liga = (el: HTMLElement | null, tilt: boolean) => {
        if (!el) return
        const move = (ev: PointerEvent) => {
          const r = el.getBoundingClientRect()
          const x = (ev.clientX - r.left) / r.width, yy = (ev.clientY - r.top) / r.height
          el.style.setProperty('--mx', `${(x * 100).toFixed(1)}%`)
          el.style.setProperty('--my', `${(yy * 100).toFixed(1)}%`)
          if (tilt) { el.style.setProperty('--rx', `${((x - .5) * 10).toFixed(2)}deg`); el.style.setProperty('--ry', `${(-(yy - .5) * 10).toFixed(2)}deg`) }
        }
        const sai = () => { el.style.removeProperty('--mx'); el.style.removeProperty('--my'); el.style.setProperty('--rx', '0deg'); el.style.setProperty('--ry', '0deg') }
        el.addEventListener('pointermove', move); el.addEventListener('pointerleave', sai)
        tiraTilt.push(() => { el.removeEventListener('pointermove', move); el.removeEventListener('pointerleave', sai) })
      }
      raiz.current!.querySelectorAll<HTMLElement>('.mk-stat').forEach(el => liga(el, false))
    }

    requestAnimationFrame(() => html.classList.add('mk-ready'))
    return () => {
      html.classList.remove('mk-page', 'mk-ready')
      io.disconnect(); cancelAnimationFrame(raf)
      window.removeEventListener('scroll', onScroll); window.removeEventListener('scroll', onScrollRede); clearTimeout(rede); window.removeEventListener('resize', medir)
      tiraTilt.forEach(f => f())
    }
  }, [])
  const d = (ms: number) => ({ '--reveal-delay': `${ms}ms` }) as React.CSSProperties

  return (
    <div className="mk" ref={raiz}>
      <div className="mk-grain" aria-hidden />

      {/* quem veio pelo link de uma distribuidora parceira */}
      {indicacao && (
        <div className="mk-indicacao" role="note">
          <span>Você veio por indicação de <b>{indicacao}</b>.</span>
          <span>Plano Revendedora: catálogo em link com Pix, R$ 67/mês, 7 dias grátis sem cartão.</span>
          <a href={SIGNUP_URL}>Começar grátis →</a>
        </div>
      )}

      {/* HERO: a promessa */}
      <section className={`mk-hero${fundo3d ? ' mk-hero-3d' : ''}`}>
        {fundo3d && <Cena3D />}
        <nav className="mk-nav" aria-label="Principal">
          <a href="/" aria-label="LuvyMetrics, início"><Logo /></a>
          <div className="mk-nav-pill glass">
            <a href="#video">Vídeo</a><a href="#tempo">Seu tempo</a><a href="#precos">Preços</a>
          </div>
          <BtnClaro href={SIGNUP_URL}>Testar grátis</BtnClaro>
        </nav>

        <div className="mk-hero-copy">
          <p className="mk-hero-tag reveal" style={d(0)}>Para lojas de lingerie e moda íntima que vendem na loja e na internet</p>
          <h1 className="reveal" style={d(60)}>
            <span>Menos tempo na planilha.</span>
            <strong>Mais tempo vendendo.</strong>
          </h1>
          <p className="mk-hero-sub reveal" style={d(150)}>
            Seu site próprio vende 24 horas com a atendente virtual. O dinheiro do Pix e do cartão cai direto na sua conta pelo Mercado Pago, e o pedido vira “pago” sozinho. Vendeu na loja, some do site na hora. Sem comissão por venda.
          </p>
          <div className="mk-hero-btns reveal" style={d(250)}>
            <BtnClaro href={SIGNUP_URL}>Testar 7 dias grátis</BtnClaro>
            <a href="#video" className="mk-btn-glass glass mk-btn-video" onClick={tocarVideo}><i aria-hidden>▶</i> Ver por dentro</a>
          </div>
          <ul className="mk-hero-chips reveal" style={d(320)} aria-label="O que vem no LuvyMetrics">
            {['PDV da loja', 'Vitrine online', 'Pix e cartão', 'Estoque inteligente', 'Histórico de vendas', 'Atendente IA'].map((c) => <li key={c}>{c}</li>)}
          </ul>
        </div>

        {!fundo3d && <div className="mk-stage" ref={metal} aria-hidden><MarcaMetal /></div>}

        <a href="#video" className="mk-scroll" onClick={tocarVideo}>Assista ao vídeo</a>
        <p className="mk-hero-note reveal" style={d(350)}>
          <b>Sem cartão de crédito.</b> Você testa tudo por 7 dias e só assina se <u>fizer sentido para a sua loja</u>.
        </p>
      </section>

      {/* VÍDEO */}
      <section className="mk-video mk-sec">
        <span className="mk-label reveal">Por dentro</span>
        <h2 className="reveal" style={d(100)}><span>Um tour completo pelo software.</span> <strong>Em menos de um minuto e meio.</strong></h2>
        <div className="mk-video-box reveal" style={d(200)}><VideoReal /></div>
        <div className="mk-capitulos reveal" style={d(260)} aria-label="Capítulos do vídeo">
          <span>Pule para:</span>
          {CAPITULOS.map(([nome, t], i) => (
            <button key={nome} type="button" onClick={() => irPara(t)}><b>{String(i + 1).padStart(2, '0')}</b>{nome}</button>
          ))}
        </div>
      </section>

      {/* SEU TEMPO */}
      <section className="mk-custo mk-sec" id="tempo">
        <span className="mk-label reveal">O seu tempo</span>
        <h2 className="reveal" style={d(100)}><span>As tarefas que</span> <strong>somem do seu dia.</strong></h2>
        <div className="mk-tarefas">
          {TAREFAS.map(([antes, depois], i) => (
            <article key={antes} className="mk-tarefa glass reveal" style={d(60 + (i % 3) * 80)}>
              <s>{antes}</s>
              <p><I n="tendencia" s={16} />{depois}</p>
            </article>
          ))}
        </div>
        <h3 className="mk-tempo-pergunta reveal">Quanto tempo isso te toma hoje? Faça a conta.</h3>
        <CalcTempo />
      </section>

      {/* TUDO QUE VEM NO LUVY */}
      <section className="mk-tudo mk-sec" id="tudo">
        <span className="mk-label reveal">O que vem no LuvyMetrics</span>
        <h2 className="reveal" style={d(100)}><span>Sua loja inteira,</span> <strong>num controle só.</strong></h2>
        {GRUPOS.map((gr) => (
          <div key={gr.g} className="mk-tudo-grupo">
            <h3 className="mk-tudo-g reveal"><span>{gr.g}</span><small>{gr.itens.length} recursos</small></h3>
            <div className="mk-tudo-grade">
              {gr.itens.map((e, i) => (
                <article key={e.t} className="mk-tudo-item glass reveal" style={d(80 + (i % 3) * 80)}>
                  <span className="mk-tudo-ico"><I n={e.icone} s={18} /></span>
                  <h4>{e.t}</h4>
                  <p>{e.x}</p>
                </article>
              ))}
            </div>
          </div>
        ))}
      </section>

      {/* TELAS REAIS */}
      <section className="mk-telas mk-sec" id="painel">
        <span className="mk-label reveal">Telas reais</span>
        <h2 className="reveal" style={d(100)}><span>O que você vê</span> <strong>quando abre o Luvy.</strong></h2>
        <div className="mk-telas-grade">
          {TELAS.map(([img, t, x], i) => (
            <figure key={img} className="mk-tela reveal" style={d(80 + (i % 2) * 120)}>
              <div className="mk-tela-img"><img src={`/landing/${img}.webp`} alt={`Tela ${t} do LuvyMetrics, com dados de exemplo`} loading="lazy" width={1440} height={900} /></div>
              <figcaption><b>{t}</b>{x}</figcaption>
            </figure>
          ))}
        </div>
        <p className="mk-telas-nota reveal">Telas do software com dados de exemplo.</p>
      </section>

      {/* SEM × COM */}
      <section className="mk-vs mk-sec">
        <span className="mk-label reveal">A diferença</span>
        <h2 className="reveal" style={d(100)}><span>Sem o LuvyMetrics,</span> <strong>e com ele.</strong></h2>
        <div className="mk-vs-tab reveal" style={d(200)} role="table" aria-label="Comparação sem e com o LuvyMetrics">
          <div className="mk-vs-head" role="row"><span role="columnheader" /><span role="columnheader">Sem</span><span role="columnheader">Com o LuvyMetrics</span></div>
          {ANTES_DEPOIS.map(([a, s, c]) => (
            <div key={a} className="mk-vs-row" role="row">
              <span role="rowheader">{a}</span>
              <span role="cell" className="sem">{s}</span>
              <span role="cell" className="com"><I n="tendencia" s={16} />{c}</span>
            </div>
          ))}
        </div>
      </section>

      {/* O HÁBITO (anti-cancelamento: o valor aparece toda semana) */}
      <section className="mk-how mk-sec" id="como">
        <span className="mk-label reveal">Como funciona</span>
        <h2 className="reveal" style={d(100)}><span>Do primeiro dia</span><strong className="grad">ao fechamento do mês.</strong></h2>
        <ol className="mk-chev">
          {PASSOS.map(([n, t, x], i) => (
            <li key={n} style={{ transitionDelay: `${i * 150 + 120}ms` }}>
              <span className="mono">{n}</span><h3>{t}</h3><p>{x}</p>
            </li>
          ))}
        </ol>
        <p className="mk-how-foot reveal"><Marca size={22} /> Cada venda atualiza o estoque e o lucro na hora. Todo dia tem um motivo para abrir.</p>
      </section>

      {/* OFERTA */}
      <section className="mk-stats mk-sec" id="precos">
        <span className="mk-label reveal">A oferta</span>
        <h2 className="reveal" style={d(100)}><span>Escolha o plano.</span> <strong>Teste 7 dias antes de pagar.</strong></h2>
        <div className="mk-dia reveal" style={d(150)}>
          <strong className="grad">R$ 6,57 por dia.</strong>
          <p>É o que custa o Pro para largar a planilha, o caderno e a conferência de Pix um por um. <b>PDV da loja, site próprio, Pix e cartão pelo Mercado Pago, estoque inteligente, clientes, fornecedores e atendente IA</b> num lugar só.</p>
          <p className="mk-dia-conta">Faça a conta: se o lucro de uma venda sua é R$ 50, <b>4 vendas no mês</b> que você deixaria de perder por demora para responder ou por estoque errado já pagam o Pro. O resultado depende da sua loja.</p>
        </div>
        <div className="mk-planos">
          {PLANOS.map((p, i) => (
            <article key={p.nome} className={`mk-plano reveal ${p.destaque ? 'destaque' : ''}`} style={d(i * 100)}>
              <div className="mk-plano-topo">
                <h3>{p.nome}</h3>
                {p.selo && <span className="mk-plano-selo">{p.selo}</span>}
              </div>
              <p className="mk-plano-para">{p.para}</p>
              {'depois' in p && p.depois && <p className="mk-plano-de">Preço de lançamento · depois R$ {p.depois}</p>}
              <div className="mk-plano-preco"><small>R$</small><b>{p.preco}</b><small>{p.periodo}</small></div>
              <p className="mk-plano-dia">Dá <b>{p.dia} por dia</b></p>
              <p className="mk-plano-nota">{p.nota}</p>
              <a className={p.destaque ? 'mk-btn-light mk-plano-cta' : 'mk-btn-glass glass mk-plano-cta'} href={SIGNUP_URL}>
                <span>{p.cta}</span>{p.destaque && <i><I n="seta" s={16} /></i>}
              </a>
              {ASSINAR[p.nome] && <a className="mk-plano-assinar" href={ASSINAR[p.nome]}>ou assinar agora com cartão</a>}
              <ul>
                {p.itens.map(it => <li key={it}><I n="tendencia" s={15} />{it.replace(/^~/, '')}{it.startsWith('~') && <em className="mk-breve">em breve</em>}</li>)}
                {p.sem && <li className="sem">{p.sem}</li>}
              </ul>
            </article>
          ))}
        </div>
        <div className="mk-oferta-cta reveal" style={d(350)}>
          <BtnClaro href={SIGNUP_URL}>Começar meus 7 dias grátis</BtnClaro>
          <span>7 dias grátis em qualquer plano. Sem cartão. Sem fidelidade no mensal.</span>
          <p className="mk-lancamento">
            <b>Preço de lançamento do Pro: R$ 197 por mês, garantido por 12 meses.</b> Depois do lançamento, o Pro passa a custar R$ 297 para quem assinar. Quem entrar agora continua pagando R$ 197 até completar 12 meses.
          </p>
        </div>
      </section>

      {/* OBJEÇÕES */}
      <section className="mk-faq mk-sec" id="duvidas">
        <span className="mk-label reveal">Dúvidas</span>
        <h2 className="reveal" style={d(100)}><span>Antes de testar,</span> <strong>tire suas dúvidas.</strong></h2>
        <div className="mk-faq-list reveal" style={d(200)}>
          {FAQ.map(([p, r]) => (
            <details key={p}><summary>{p}<i aria-hidden /></summary><p>{r}</p></details>
          ))}
        </div>
      </section>

      {/* MANIFESTO */}
      <section className="mk-why mk-sec" ref={why}>
        <div className="mk-why-txt">
          <h2 className="mk-shine reveal"><span data-t="Venda em todo lugar.">Venda em todo lugar.</span><span data-t="Controle de um lugar só." className="g">Controle de um lugar só.</span></h2>
          <p className="reveal" style={d(150)}>Quem vende na loja, no site e no WhatsApp não tem tempo a perder com planilha. Precisa de um estoque só, do Pix conferido e do lucro de verdade no fim do dia.</p>
          <div className="mk-princ reveal" style={d(250)}>
            <div><I n="pino" /><h4>Todos os canais</h4><p>Loja física, site, WhatsApp e Instagram.</p></div>
            <div><I n="calc" /><h4>Com todas as taxas</h4><p>Preço que fecha a conta.</p></div>
            <div><I n="cadeado" /><h4>Privado</h4><p>Nenhuma outra loja vê os seus números.</p></div>
          </div>
        </div>
        <div className="mk-ghost" ref={ghost} aria-hidden><Marca size={520} /></div>
      </section>

      {/* CTA */}
      <section className="mk-cta-wrap mk-sec">
        <div className="mk-cta">
          <div className="reveal"><Logo claro={false} /></div>
          <h2 className="reveal" style={d(100)}>Seu tempo de volta para vender.</h2>
          <p className="reveal" style={d(200)}>7 dias com tudo liberado, sem cartão. Se não fizer sentido para a sua loja, é só não assinar.</p>
          <div className="mk-cta-btns reveal" style={d(300)}>
            <a href={SIGNUP_URL} className="mk-btn-dark">Testar 7 dias grátis <I n="seta" s={16} /></a>
            <a href="#video" className="mk-btn-white" onClick={tocarVideo}>Ver o vídeo de novo</a>
          </div>
          <hr className="reveal" style={d(380)} />
          <small className="reveal" style={d(440)}>Feito para lojistas de moda íntima do Brasil.</small>
        </div>
      </section>

      {/* RODAPÉ */}
      <footer className="mk-foot">
        <div className="mk-foot-top">
          <div className="mk-foot-brand">
            <Logo />
            <p>Loja online e controle de estoque para moda íntima.</p>
            {(WHATSAPP || INSTAGRAM) && (
              <div className="mk-social">
                {INSTAGRAM && <a href={`https://instagram.com/${INSTAGRAM}`} className="glass" aria-label="Instagram" target="_blank" rel="noopener noreferrer"><I n="insta" s={18} /></a>}
                {WHATSAPP && <a href={WHATSAPP} className="glass" aria-label="WhatsApp" target="_blank" rel="noopener noreferrer"><I n="chat" s={18} /></a>}
              </div>
            )}
          </div>
          <div className="mk-foot-cols">
            <div><h6>Produto</h6><a href="#video">Vídeo</a><a href="#tudo">O que vem</a><a href="#tempo">Seu tempo</a><a href="#precos">Preços</a></div>
            <div><h6>Outros ramos</h6><a href="/semijoias">Semijoias e acessórios</a><a href="/maquiagem">Maquiagem e cosméticos</a></div>
            <div><h6>Conta</h6><a href="/entrar">Entrar</a><a href={SIGNUP_URL}>Testar grátis</a></div>
            <div><h6>Ajuda</h6><a href="#duvidas">Dúvidas</a>{WHATSAPP && <a href={WHATSAPP} target="_blank" rel="noopener noreferrer">WhatsApp</a>}</div>
            <div><h6>Legal</h6><a href="/termos">Termos de Uso</a><a href="/privacidade">Privacidade</a><a href="mailto:luvymetrics@gmail.com">luvymetrics@gmail.com</a></div>
          </div>
        </div>
        <div className="mk-foot-line">© {new Date().getFullYear()} LuvyMetrics</div>
        <div className="mk-foot-giant" aria-hidden>LuvyMetrics</div>
      </footer>
    </div>
  )
}
