import { Sora, Fraunces } from 'next/font/google'
import { MarcaRamo } from './MarcaRamo'
import '../parceiros/parceiros.css'
import './nicho.css'

const sora = Sora({ subsets: ['latin'], weight: ['400', '500', '600', '700'], variable: '--pc-sans' })
const fraunces = Fraunces({ subsets: ['latin'], weight: ['500', '600'], style: ['normal', 'italic'], variable: '--pc-serif' })

type DadosNicho = {
  tag: string
  titulo: [string, string]
  sub: string
  zap: string
  recursos: [string, string][]
  telas: { arquivo: string; t: string; x: string }[]
  perguntas: [string, string][]
}

// Só entra aqui o que já funciona no software.
const PRECO: [string, string] = ['Quanto custa?', 'O Revendedora é R$ 67 por mês, com até 200 produtos. O Starter é R$ 97 e tem caixa de loja física e produtos sem limite. O Pro, com atendente virtual, é R$ 197. São 7 dias grátis, sem cartão, e no plano mensal não tem fidelidade.']
const RECEBER: [string, string] = ['Como eu recebo?', 'Direto na sua conta: pela sua chave Pix ou conectando o seu Mercado Pago, com Pix e cartão. O LuvyMetrics não cobra comissão por venda. As taxas do Mercado Pago são as do seu contrato com eles.']
const ONDE: [string, string] = ['É no computador ou no celular?', 'Você cuida da loja pelo computador. A cliente abre o seu catálogo pelo celular, direto no link, sem instalar nada.']

const NICHOS: Record<'semijoias' | 'maquiagem', DadosNicho> = {
  semijoias: {
    tag: 'Para lojas e revendedoras de semijoias e acessórios',
    titulo: ['Suas peças num link só.', 'O estoque se acerta sozinho.'],
    sub: 'Brinco, colar e pulseira com foto, preço e Pix num catálogo em link. Vendeu, o estoque baixa na hora e você vê o que precisa repor.',
    zap: 'Oi! Vi a página de semijoias da LuvyMetrics e quero saber mais.',
    recursos: [
      ['Catálogo em link com Pix', 'A cliente escolhe as peças, monta a sacola e paga. Você manda um link em vez de foto por foto.'],
      ['Etiqueta com código de barras', 'Imprima a etiqueta com nome, preço e código, e use o código para achar a peça na hora da venda.'],
      ['Fiado e parcelas', 'Quem levou, quanto falta e o que está atrasado. O lembrete sai pronto para o WhatsApp.'],
      ['O que acabou e o que está parado', 'O software mostra o que repor pela sua venda e as peças que não giram, para você pôr em promoção.'],
    ],
    telas: [
      { arquivo: 'vender', t: 'Venda na loja', x: 'Toque na peça, escolha a forma de pagamento e pronto.' },
      { arquivo: 'etiquetas', t: 'Etiquetas', x: 'Nome, preço e código de barras prontos para imprimir.' },
    ],
    perguntas: [
      ['Controla maleta de revendedora?', 'Ainda não. Hoje o LuvyMetrics serve para quem vende o próprio estoque, na loja, no WhatsApp ou no Instagram.'],
      ['Tenho muitas peças. Preciso cadastrar uma por uma?', 'Não. Se você já tem uma planilha, é só importar e conferir as colunas.'],
      ONDE, RECEBER, PRECO,
    ],
  },
  maquiagem: {
    tag: 'Para lojas e revendedoras de maquiagem e cosméticos',
    titulo: ['Todas as cores num link só.', 'E o aviso antes de acabar.'],
    sub: 'Batom, base e skincare com foto, preço e Pix num catálogo em link. Vendeu, o estoque baixa na hora e o software avisa o que está acabando.',
    zap: 'Oi! Vi a página de maquiagem da LuvyMetrics e quero saber mais.',
    recursos: [
      ['Catálogo em link com Pix', 'A cliente escolhe os produtos, monta a sacola e paga. Você manda um link em vez de foto por foto.'],
      ['Aviso de estoque baixo', 'Você diz com quantas unidades quer ser avisada. Quando chegar nesse número, o produto aparece na lista.'],
      ['Aviso de validade', 'Informe quantas unidades vencem em cada data. Faltando 60 dias, o software avisa a tempo de você vender.'],
      ['Fiado e parcelas', 'Quem levou, quanto falta e o que está atrasado. O lembrete sai pronto para o WhatsApp.'],
    ],
    telas: [
      { arquivo: 'vender', t: 'Venda na loja', x: 'Toque no produto, escolha a forma de pagamento e pronto.' },
      { arquivo: 'produtos', t: 'Produtos e estoque', x: 'Quanto tem, quanto custou e a margem de cada um.' },
    ],
    perguntas: [
      ['Controla a validade?', 'Sim. Você informa quantas unidades vencem em cada data e o software avisa quando faltarem 60 dias. Dá para pôr em promoção na vitrine antes de vencer.'],
      ['Tenho muitos produtos. Preciso cadastrar um por um?', 'Não. Se você já tem uma planilha, é só importar e conferir as colunas.'],
      ONDE, RECEBER, PRECO,
    ],
  },
}

const PLANOS: [string, string, string][] = [
  ['Revendedora', '67', 'Catálogo em link com Pix e cartão, estoque de até 200 produtos, clientes e lucro de cada peça.'],
  ['Starter', '97', 'Para a loja física: produtos sem limite, venda no balcão, caixa do dia e lucro de cada venda. Sem catálogo em link.'],
  ['Pro', '197', 'Tudo do Starter, mais o catálogo em link sem limite de produtos e a atendente virtual 24h. Preço de lançamento por 12 meses, depois R$ 297.'],
]

export default function Nicho({ ramo }: { ramo: 'semijoias' | 'maquiagem' }) {
  const n = NICHOS[ramo]
  const zap = 'https://wa.me/551151072244?text=' + encodeURIComponent(n.zap)
  const pasta = `/landing/${ramo}`
  return (
    <div className={`pc nc nc-${ramo} ${sora.variable} ${fraunces.variable}`}>
      <MarcaRamo ramo={ramo} />
      <header className="pc-top">
        <a href="/" className="pc-logo">LuvyMetrics</a>
        <nav className="pc-nav"><a href="#precos" className="pc-link">Preços</a><a href="/criar-conta" className="pc-btn pc-btn-sm">Testar grátis</a></nav>
      </header>

      <section className="pc-hero">
        <div>
          <p className="pc-kick">{n.tag}</p>
          <h1>{n.titulo[0]} <em>{n.titulo[1]}</em></h1>
          <p className="pc-sub">{n.sub}</p>
          <div className="pc-btns">
            <a href="/criar-conta" className="pc-btn">Testar 7 dias grátis</a>
            <a href={zap} className="pc-btn pc-btn-ghost">Falar no WhatsApp</a>
          </div>
          <ul className="pc-chips"><li>Sem cartão</li><li>Sem comissão por venda</li><li>Sem fidelidade no mensal</li></ul>
        </div>
        <figure className="nc-tela">
          <img src={`${pasta}/catalogo.webp`} alt="Catálogo em link feito no LuvyMetrics, com produtos de exemplo" width={1280} height={1040} />
          <figcaption>Catálogo em link feito no software. Loja, produtos e ilustrações de exemplo.</figcaption>
        </figure>
      </section>

      <section className="pc-sec">
        <p className="pc-kick">O que você ganha</p>
        <h2>Menos foto no WhatsApp. Mais controle da loja.</h2>
        <div className="pc-cards">{n.recursos.map(([t, d]) => <article key={t}><h3>{t}</h3><p>{d}</p></article>)}</div>
      </section>

      <section className="pc-sec" style={{ paddingTop: 0 }}>
        <p className="pc-kick">Por dentro</p>
        <h2>O que você vê no computador</h2>
        <div className="nc-telas">
          {n.telas.map((t) => (
            <figure key={t.arquivo} className="nc-tela">
              <img src={`${pasta}/${t.arquivo}.webp`} alt={`Tela ${t.t} do LuvyMetrics, com dados de exemplo`} width={1280} height={800} loading="lazy" />
              <figcaption><b>{t.t}</b>{t.x} Dados de exemplo.</figcaption>
            </figure>
          ))}
        </div>
      </section>

      <section className="pc-sec pc-escuro" id="precos">
        <p className="pc-kick">Preços</p>
        <h2>Teste 7 dias. Depois, escolha o plano.</h2>
        <div className="nc-planos">
          {PLANOS.map(([nome, preco, x]) => <article key={nome} className="nc-plano"><h3>{nome}</h3><strong>R$ {preco}<small> por mês</small></strong><p>{x}</p></article>)}
        </div>
        <div className="nc-planos-pe"><a href="/criar-conta" className="pc-btn">Começar meus 7 dias grátis</a><p>Sem cartão. Se não fizer sentido, é só não assinar.</p></div>
      </section>

      <section className="pc-sec">
        <p className="pc-kick">Perguntas</p>
        <h2>Antes de testar</h2>
        <div className="pc-faq">{n.perguntas.map(([p, r]) => <details key={p}><summary>{p}</summary><p>{r}</p></details>)}</div>
      </section>

      <section className="pc-fim">
        <h2>Veja a sua loja funcionando</h2>
        <p>Crie a conta, cadastre algumas peças e mande o link para uma cliente.</p>
        <a href="/criar-conta" className="pc-btn">Testar 7 dias grátis</a>
        <p className="pc-zap">Dúvidas no WhatsApp: <a href={zap}>(11) 5107-2244</a></p>
      </section>

      <footer className="pc-rodape"><a href="/">LuvyMetrics</a> · <a href="/termos">Termos</a> · <a href="/privacidade">Privacidade</a></footer>
    </div>
  )
}
