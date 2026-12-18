import type { Metadata } from 'next'
import { Sora, Fraunces } from 'next/font/google'
import Calculadora from './Calculadora'
import MensagemGrupo from './MensagemGrupo'
import './parceiros.css'

const sora = Sora({ subsets: ['latin'], weight: ['400', '500', '600', '700'], variable: '--pc-sans' })
const fraunces = Fraunces({ subsets: ['latin'], weight: ['500', '600'], style: ['normal', 'italic'], variable: '--pc-serif' })

export const metadata: Metadata = {
  title: 'Parceria LuvyMetrics — 20% de cada mensalidade para marcas e distribuidoras',
  description:
    'Indique o LuvyMetrics para as suas revendedoras e receba 20% de cada mensalidade paga, todo mês. Custo zero, sem fidelidade, Pix até o dia 10.',
  alternates: { canonical: '/parceiros' },
}

const ZAP = 'https://wa.me/551151072244?text=' + encodeURIComponent('Oi! Vi a página de parceria da LuvyMetrics e quero ser parceira.')

const PASSOS = [
  ['Você recebe um link só seu', 'Com o nome da sua marca, pra mandar no grupo e no WhatsApp das revendedoras. Ele abre a nossa página completa, com vídeo, telas e planos.'],
  ['A revendedora entra por ele', 'Ela cria a conta, monta o catálogo em link e ganha 7 dias grátis. Fica marcada como sua, pra sempre.'],
  ['Ela assina, você ganha', '20% da mensalidade paga de qualquer plano vai pra você, todo mês, enquanto ela continuar usando. Se ela for pro Pro, você ganha mais.'],
  ['Pix até o dia 10', 'Todo mês a gente paga o seu Pix referente ao mês anterior e manda o resumo de quem pagou.'],
]

const REVENDEDORA = [
  ['Catálogo em link', 'Foto, preço e tamanho num link só. Nada de mandar 30 fotos pra cada cliente.'],
  ['Pix direto na conta dela', 'Ela conecta o Mercado Pago dela. A cliente paga e o dinheiro cai na conta dela, não na nossa.'],
  ['0% sobre as vendas', 'A gente não fica com nada do que ela vende. Só existe a mensalidade (a taxa do Mercado Pago é a normal dele).'],
  ['O que acabou, pra repor', 'Cada venda baixa o estoque. Ela vê o que acabou e faz o pedido de reposição com você.'],
]

const PERGUNTAS = [
  ['Preciso pagar alguma coisa?', 'Não. A parceria não tem custo nenhum pra sua marca.'],
  ['Tem contrato ou fidelidade?', 'Não tem fidelidade. Se quiser parar de indicar, é só parar.'],
  ['Como eu sei quem entrou pelo meu link?', 'O link marca cada loja criada por ele. Todo mês você recebe o resumo com as revendedoras que pagaram e o valor da sua comissão.'],
  ['O teste grátis conta?', 'Não. A comissão é sobre a mensalidade paga. Nos 7 dias grátis ainda não tem pagamento.'],
  ['Quanto a revendedora paga?', 'O plano Revendedora é R$ 67 por mês, sem fidelidade, com até 200 produtos no catálogo. Quem quer site próprio com Pix e cartão e atendente IA vai pro Pro, R$ 197 por mês.'],
  ['Vale pra qualquer plano?', 'Sim, com o mesmo link. Revendedora R$ 67 dá R$ 13,40 por mês pra você; Pro R$ 197 dá R$ 39,40; Starter R$ 97 dá R$ 19,40. No plano anual (Business, R$ 1.970), você recebe R$ 394 no mês em que ele for pago.'],
  ['E se a revendedora não souber montar o catálogo?', 'Pras primeiras, a gente monta de graça: ela manda as fotos com preço e tamanho, e em até 24h recebe o link pronto.'],
]

export default function Parceiros() {
  return (
    <div className={`pc ${sora.variable} ${fraunces.variable}`}>
      <header className="pc-top">
        <a href="/" className="pc-logo">LuvyMetrics</a>
        <nav className="pc-nav"><a href="/" className="pc-link">Ver o software</a><a href={ZAP} className="pc-btn pc-btn-sm">Falar no WhatsApp</a></nav>
      </header>

      <section className="pc-hero">
        <div className="pc-hero-txt">
          <p className="pc-kick">Parceria para marcas e distribuidoras</p>
          <h1>Suas revendedoras organizadas. <em>20% de cada mensalidade</em> pra você, todo mês.</h1>
          <p className="pc-sub">Você indica o LuvyMetrics pras suas revendedoras. Elas vendem com catálogo em link e Pix, e repõem com você. Você não paga nada.</p>
          <div className="pc-btns">
            <a href={ZAP} className="pc-btn">Quero ser parceira</a>
            <a href="#video" className="pc-btn pc-btn-ghost">Ver o vídeo de 1 minuto</a>
          </div>
          <ul className="pc-chips">
            <li>Custo zero</li><li>Sem fidelidade</li><li>Pix até o dia 10</li>
          </ul>
        </div>
        <div className="pc-video" id="video">
          <video src="/video/parceria.mp4" poster="/video/parceria-capa.jpg" controls playsInline preload="none" />
          <p className="pc-nota">Voz gerada por IA.</p>
        </div>
      </section>

      <section className="pc-sec">
        <p className="pc-kick">Como funciona</p>
        <h2>Quatro passos. Você só manda o link.</h2>
        <ol className="pc-passos">
          {PASSOS.map(([t, d], i) => (
            <li key={t}><span>{i + 1}</span><h3>{t}</h3><p>{d}</p></li>
          ))}
        </ol>
      </section>

      <section className="pc-sec pc-escuro">
        <p className="pc-kick">Faça a conta</p>
        <h2>Quanto a sua rede pode render por mês</h2>
        <Calculadora />
      </section>

      <section className="pc-sec">
        <p className="pc-kick">O que a revendedora ganha</p>
        <h2>Ela vende mais organizada. E isso volta pra você em pedido.</h2>
        <div className="pc-cards">
          {REVENDEDORA.map(([t, d]) => (
            <article key={t}><h3>{t}</h3><p>{d}</p></article>
          ))}
        </div>
        <div className="pc-app">
          <div>
            <h3>Quer ver o software por dentro?</h3>
            <p>É essa página que as suas revendedoras vão ver: vídeo do software, telas reais e o que cada plano faz. Pra elas, mande sempre o seu link de parceira. Ele abre essa mesma página e marca a revendedora como sua.</p>
          </div>
          <div className="pc-app-btns">
            <a href="/#video" className="pc-btn">Ver o LuvyMetrics por dentro</a>
            <a href="/#precos" className="pc-btn pc-btn-ghost">Ver os planos</a>
          </div>
        </div>
      </section>

      <section className="pc-sec">
        <p className="pc-kick">Mensagem pronta</p>
        <h2>Você não precisa escrever nada. <em>É só copiar e mandar no grupo.</em></h2>
        <MensagemGrupo />
      </section>

      <section className="pc-sec">
        <p className="pc-kick">Perguntas</p>
        <h2>O que todo mundo pergunta</h2>
        <div className="pc-faq">
          {PERGUNTAS.map(([p, r]) => (
            <details key={p}><summary>{p}</summary><p>{r}</p></details>
          ))}
        </div>
      </section>

      <section className="pc-fim">
        <h2>Topa?</h2>
        <p>Chama a gente no WhatsApp que a gente te manda o seu link de parceira.</p>
        <a href={ZAP} className="pc-btn">Quero ser parceira</a>
        <p className="pc-zap">WhatsApp (11) 5107-2244</p>
      </section>

      <footer className="pc-rodape">
        <a href="/">LuvyMetrics</a> · <a href="/termos">Termos</a> · <a href="/privacidade">Privacidade</a>
      </footer>
    </div>
  )
}
