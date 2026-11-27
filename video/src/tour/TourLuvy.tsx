// Tour completo do LuvyMetrics (~84 s). Telas reais da prévia (dados de exemplo).
// Cada capítulo mostra uma tela inteira e depois a câmera dá zoom em cada parte,
// com moldura de destaque e a explicação acumulando na coluna da esquerda.
import { Audio, Video } from '@remotion/media'
import { AbsoluteFill, Img, Sequence, interpolate, staticFile, useCurrentFrame } from 'remotion'
import { Palavras, Rotulo } from '../produto/Texto'
import { COR, EASE, TIPO, b, clamp, colunaX, fontFamily } from '../produto/sistema'

type R = [number, number, number, number] // x, y, largura, altura em px da tela (1440 de largura)
type Batida = { r: R; texto: string; img?: string }
type Capitulo = { id: string; nome: string; titulo: string; destaque: string[]; img: string; alt: number; janela: string; batidas: Batida[] }

const CAPS: Capitulo[] = [
  {
    id: 'hoje', nome: 'Painel do dia', titulo: 'Abriu o Luvy, já sabe como está a loja.', destaque: ['loja'], img: 'hoje', alt: 900, janela: 'Hoje',
    batidas: [
      { r: [281, 178, 700, 254], texto: 'Quanto vendeu e quanto lucrou hoje' },
      { r: [281, 446, 1115, 161], texto: 'A semana: pedidos, o que repor e dinheiro parado' },
      { r: [281, 623, 1115, 277], texto: 'O que está acabando e o caixa do dia' },
    ],
  },
  {
    id: 'vender', nome: 'Venda na loja', titulo: 'Vender na loja leva 3 toques.', destaque: ['3', 'toques'], img: 'vender', alt: 900, janela: 'Vender',
    batidas: [
      { r: [281, 241, 718, 331], texto: 'Toca no produto ou passa o código de barras' },
      { r: [1035, 412, 342, 130], texto: 'Marca onde vendeu e como a cliente pagou' },
      { r: [1035, 367, 342, 239], texto: 'Finaliza: o estoque baixa na mesma hora' },
    ],
  },
  {
    id: 'loja', nome: 'Vitrine online', titulo: 'Sua loja online, com a sua cara.', destaque: ['sua', 'cara'], img: 'loja', alt: 1700, janela: 'Sua vitrine',
    batidas: [
      { r: [176, 34, 1088, 519], texto: 'Seu logo, sua cor e sua capa' },
      { r: [232, 352, 836, 73], texto: 'Retirada, entrega na cidade e envio para todo o Brasil' },
      { r: [176, 701, 1088, 502], texto: 'Produtos com foto, preço e o estoque de verdade' },
    ],
  },
  {
    id: 'produto', nome: 'Produtos', titulo: 'Cada produto do jeito que vende.', destaque: ['vende'], img: 'produto', alt: 900, janela: 'Produto',
    batidas: [
      { r: [281, 178, 549, 265], texto: 'Até 4 fotos, direto do celular' },
      { r: [846, 178, 549, 330], texto: 'Descrição e destaque na vitrine' },
    ],
  },
  {
    id: 'pedidos', nome: 'Pedidos do site', titulo: 'Do pagamento à entrega, num lugar só.', destaque: ['entrega'], img: 'pedidos', alt: 900, janela: 'Pedidos',
    batidas: [
      { r: [281, 178, 1115, 119], texto: 'Cada pedido na sua etapa: novo, pago, a caminho' },
      { r: [281, 312, 1115, 44], texto: 'Avisa o que passou do prazo' },
      { r: [282, 464, 1112, 344], texto: 'Itens, endereço e aviso à cliente no WhatsApp' },
    ],
  },
  {
    id: 'repor', nome: 'Estoque inteligente', titulo: 'O estoque te diz o que comprar.', destaque: ['comprar'], img: 'repor', alt: 900, janela: 'Estoque inteligente',
    batidas: [
      { r: [281, 228, 1115, 119], texto: 'Quanto falta e quanto custa repor' },
      { r: [281, 364, 1115, 224], texto: 'Quando cada produto acaba, pela sua venda real' },
      { r: [280, 600, 433, 46], texto: 'Lista de compras pronta para o fornecedor' },
    ],
  },
  {
    id: 'historico', nome: 'Histórico de vendas', titulo: 'Seu histórico de vendas, explicado.', destaque: ['histórico'], img: 'historico', alt: 2900, janela: 'Histórico de vendas',
    batidas: [
      { r: [280, 177, 1115, 162], texto: 'Hoje, semana, mês e ano, com quanto subiu ou caiu' },
      { r: [280, 606, 1115, 300], texto: 'Mês a mês, comparado com o anterior e o ano passado' },
      { r: [280, 1522, 488, 464], texto: 'Os dias da semana que mais vendem' },
      { r: [783, 1522, 612, 464], texto: 'Os horários de pico, para estar na loja' },
      { r: [280, 2005, 1115, 409], texto: 'O que vende mais em cada época do ano' },
    ],
  },
  {
    id: 'atendente', nome: 'Atendente IA', titulo: 'Uma atendente IA na vitrine, 24 horas.', destaque: ['IA'], img: 'atendente', alt: 900, janela: 'Atendente IA',
    batidas: [
      { r: [1102, 364, 275, 522], texto: 'Indica só o que você tem em estoque' },
      { r: [299, 331, 513, 339], texto: 'Você escolhe o nome, o jeito e o que ela sabe' },
    ],
  },
  {
    id: 'comeco', nome: 'Primeiro dia', titulo: 'Começa hoje, com a planilha que você já tem.', destaque: ['planilha'], img: 'importar', alt: 900, janela: 'Importar planilha',
    batidas: [
      { r: [0, 0, 1440, 900], texto: 'A IA entende as colunas e o estoque entra' },
      { r: [0, 0, 1440, 900], texto: 'Tutorial em vídeo de cada tela, no menu Ajuda', img: 'ajuda' },
    ],
  },
]

// ---------- tempo ----------
const ABERTURA = b(8)          // 4 s
const INTRO = b(2)             // 1 s de tela inteira antes do primeiro zoom
const BATIDA = b(5)            // 2,5 s por destaque
const FINAL = b(12)            // 6 s
const inicios: number[] = []
{ let t = ABERTURA; for (const c of CAPS) { inicios.push(t); t += INTRO + c.batidas.length * BATIDA } }
const FIM_CAPS = inicios[inicios.length - 1] + INTRO + CAPS[CAPS.length - 1].batidas.length * BATIDA
export const DURACAO_TOUR = FIM_CAPS + FINAL
export const CORTES_TOUR = inicios.map((f) => f / 30) // em segundos (para a trilha)
const durCap = (c: Capitulo) => INTRO + c.batidas.length * BATIDA

// ---------- janela e câmera ----------
const JW = 1140, JH = 712, JX = 660, JY = 214, LARG = 1440
type Cam = { s: number; x: number; y: number }
function enquadra([x, y, w, h]: R, alt: number): Cam {
  const min = JW / LARG
  const s = Math.max(min, Math.min(2.3, Math.min(JW / (w + 60), JH / (h + 60))))
  let tx = JW / 2 - (x + w / 2) * s, ty = JH / 2 - (y + h / 2) * s
  tx = Math.min(0, Math.max(JW - LARG * s, tx))
  ty = alt * s <= JH ? 0 : Math.min(0, Math.max(JH - alt * s, ty))
  return { s, x: tx, y: ty }
}
const CHEIA: R = [0, 0, 1440, 900]

const Janela: React.FC<{ c: Capitulo; dur: number }> = ({ c, dur }) => {
  const f = useCurrentFrame()
  // pontos da câmera: tela inteira → cada destaque (chega em 18 quadros, deriva um pouco)
  const pts: { f: number; cam: Cam }[] = [{ f: 0, cam: enquadra(CHEIA, c.alt) }, { f: INTRO, cam: enquadra(CHEIA, c.alt) }]
  c.batidas.forEach((bt, i) => {
    const ini = INTRO + i * BATIDA
    const alvo = enquadra(bt.r, c.alt)
    pts.push({ f: ini + 20, cam: alvo }, { f: ini + BATIDA, cam: { ...alvo, s: alvo.s * 1.015, x: alvo.x - (JW * 0.0075), y: alvo.y - (JH * 0.0075) } })
  })
  const i = Math.max(0, pts.findIndex((p, k) => f >= p.f && f < (pts[k + 1]?.f ?? Infinity)))
  const a = pts[i], z = pts[i + 1] ?? a
  const t = z === a ? 0 : EASE.camera(Math.min(1, Math.max(0, (f - a.f) / (z.f - a.f))))
  const cam = { s: a.cam.s + (z.cam.s - a.cam.s) * t, x: a.cam.x + (z.cam.x - a.cam.x) * t, y: a.cam.y + (z.cam.y - a.cam.y) * t }

  const entra = interpolate(f, [0, 14], [0, 1], { ...clamp, easing: EASE.entra })
  const sai = interpolate(f, [dur - 10, dur], [1, 0], { ...clamp, easing: EASE.sai })
  const atual = Math.floor((f - INTRO) / BATIDA)
  const bt = c.batidas[atual]
  const fb = f - INTRO - atual * BATIDA
  const moldura = bt && bt.r[2] < 1440 ? interpolate(fb, [14, 24, BATIDA - 8, BATIDA - 2], [0, 1, 1, 0], clamp) : 0
  const pad = 10
  return (
    <div style={{ position: 'absolute', left: JX, top: JY - 44, width: JW, perspective: 1800, opacity: Math.min(entra, sai) }}>
      <div style={{
        borderRadius: 22, overflow: 'hidden', background: '#fbf8fa',
        boxShadow: '0 60px 140px rgba(0,0,0,.6), 0 0 0 1px rgba(255,255,255,.1), 0 0 120px rgba(214,60,160,.22)',
        transform: `rotateY(${interpolate(entra, [0, 1], [-16, -4]) + interpolate(sai, [0, 1], [10, 0])}deg) translateX(${interpolate(entra, [0, 1], [120, 0])}px) scale(${interpolate(sai, [0, 1], [0.96, 1])})`,
      }}>
        {/* barra da janela */}
        <div style={{ height: 44, background: '#1c1320', display: 'flex', alignItems: 'center', gap: 8, padding: '0 18px', fontFamily }}>
          {['#ff5f57', '#febc2e', '#28c840'].map((cor) => <span key={cor} style={{ width: 12, height: 12, borderRadius: 6, background: cor, opacity: 0.85 }} />)}
          <span style={{ marginLeft: 18, fontSize: 17, fontWeight: 600, color: 'rgba(255,255,255,.7)' }}>LuvyMetrics · {c.janela}</span>
        </div>
        <div style={{ position: 'relative', width: JW, height: JH, overflow: 'hidden' }}>
          <div style={{ position: 'absolute', left: 0, top: 0, width: LARG, height: c.alt, transformOrigin: '0 0', transform: `translate(${cam.x}px, ${cam.y}px) scale(${cam.s})` }}>
            <Img src={staticFile(`tour/${c.img}.png`)} style={{ width: LARG, height: c.alt, display: 'block' }} />
            {c.batidas.map((x, k) => x.img && f >= INTRO + k * BATIDA - 2 ? (
              <Img key={k} src={staticFile(`tour/${x.img}.png`)} style={{ position: 'absolute', inset: 0, width: LARG, height: c.alt, opacity: interpolate(f, [INTRO + k * BATIDA - 2, INTRO + k * BATIDA + 10], [0, 1], clamp) }} />
            ) : null)}
            {bt && moldura > 0 && (
              <div style={{
                position: 'absolute', left: bt.r[0] - pad, top: bt.r[1] - pad, width: bt.r[2] + pad * 2, height: bt.r[3] + pad * 2,
                borderRadius: 16, border: `${3 / cam.s}px solid ${COR.rosa}`, opacity: moldura,
                boxShadow: `0 0 0 9999px rgba(20,10,24,${0.38 * moldura}), 0 0 ${30 / cam.s}px rgba(255,95,162,.6)`,
              }} />
            )}
          </div>
        </div>
      </div>
    </div>
  )
}

/** Coluna da esquerda: rótulo, título e a lista de explicações que vai acumulando. */
const Explica: React.FC<{ c: Capitulo; n: number; dur: number }> = ({ c, n, dur }) => {
  const f = useCurrentFrame()
  const atual = Math.floor((f - INTRO) / BATIDA)
  const some = interpolate(f, [dur - 10, dur - 2], [1, 0], clamp)
  return (
    <div style={{ position: 'absolute', left: colunaX(1) - 20, top: 220, width: 470 }}>
      <Rotulo n={String(n).padStart(2, '0')} texto={c.nome} de={2} ate={dur - 4} />
      <Palavras texto={c.titulo} de={6} ate={dur - 6} destaque={c.destaque} tamanho={52} passo={2} />
      <div style={{ marginTop: 40, display: 'grid', gap: 16, opacity: some }}>
        {c.batidas.map((bt, i) => {
          const ini = INTRO + i * BATIDA + 6
          const o = interpolate(f, [ini, ini + 12], [0, 1], { ...clamp, easing: EASE.entra })
          const y = interpolate(f, [ini, ini + 16], [18, 0], { ...clamp, easing: EASE.entra })
          const agora = i === atual
          return (
            <div key={i} style={{ display: 'flex', gap: 14, alignItems: 'flex-start', opacity: o * (agora ? 1 : 0.5), transform: `translateY(${y}px)`, fontFamily }}>
              <span style={{ flex: '0 0 30px', height: 30, marginTop: 2, borderRadius: 15, display: 'grid', placeItems: 'center', fontSize: 16, fontWeight: 800, color: '#fff', background: agora ? COR.grad : 'rgba(255,255,255,.14)' }}>{i < atual ? '✓' : i + 1}</span>
              <span style={{ fontSize: 28, fontWeight: agora ? 700 : 500, lineHeight: 1.25, letterSpacing: '-0.01em', color: COR.tinta }}>{bt.texto}</span>
            </div>
          )
        })}
      </div>
    </div>
  )
}

const Final: React.FC = () => {
  const f = useCurrentFrame()
  const sobe = (de: number) => ({
    opacity: interpolate(f, [de, de + 14], [0, 1], { ...clamp, easing: EASE.entra }),
    transform: `translateY(${interpolate(f, [de, de + 18], [26, 0], { ...clamp, easing: EASE.entra })}px)`,
  })
  const apaga = interpolate(f, [FINAL - 16, FINAL], [1, 0], clamp)
  return (
    <AbsoluteFill style={{ alignItems: 'center', justifyContent: 'center', opacity: apaga, fontFamily }}>
      <div style={{ display: 'grid', justifyItems: 'center', textAlign: 'center' }}>
        <div style={{ ...sobe(0), transform: `${sobe(0).transform} scale(${interpolate(f, [0, 30], [0.85, 1], { ...clamp, easing: EASE.entra })})` }}>
          <Video src={staticFile('logo-3d.webm')} loop muted style={{ width: 300, height: 300 }} />
        </div>
        <div style={{ ...TIPO.titulo, fontSize: 88, color: COR.tinta, marginTop: -16, ...sobe(8) }}>LuvyMetrics</div>
        <div style={{ ...TIPO.apoio, color: COR.apagado, marginTop: 12, ...sobe(18) }}>Sua loja inteira. Numa tela só.</div>
        <div style={{ marginTop: 34, fontWeight: 700, fontSize: 32, color: '#fff', padding: '20px 40px', borderRadius: 999, background: COR.grad, boxShadow: '0 20px 60px rgba(214,60,160,.5)', ...sobe(30) }}>
          Teste 7 dias grátis
        </div>
        <div style={{ ...TIPO.apoio, fontSize: 30, marginTop: 22, color: COR.apagado, ...sobe(40) }}>
          <b style={{ color: COR.tinta }}>R$ 6,57 por dia</b> no plano Pro.
        </div>
      </div>
    </AbsoluteFill>
  )
}

export const TourLuvy: React.FC = () => {
  const frame = useCurrentFrame()
  const fundo = `radial-gradient(55% 60% at ${30 + Math.sin(frame / 120) * 10}% 40%, rgba(214,60,160,${0.16 + 0.04 * Math.sin((frame / 15) * Math.PI)}), transparent 70%), radial-gradient(50% 55% at 80% 75%, rgba(125,82,255,.14), transparent 70%)`
  const capAtual = inicios.reduce((acc, ini, k) => (frame >= ini ? k : acc), -1)
  const progresso = frame >= ABERTURA && frame < FIM_CAPS
  return (
    <AbsoluteFill style={{ backgroundColor: COR.fundo, overflow: 'hidden', fontFamily }}>
      <AbsoluteFill style={{ background: fundo }} />

      {/* abertura */}
      <AbsoluteFill style={{ alignItems: 'center', justifyContent: 'center', textAlign: 'center' }}>
        <div style={{ display: 'grid', gap: 10, justifyItems: 'center' }}>
          <Rotulo n="TOUR" texto="LuvyMetrics por dentro" de={b(0.5)} ate={b(7.5)} />
          <Palavras texto="Um dia na sua loja," de={b(1)} ate={b(7.5)} centro />
          <Palavras texto="com o LuvyMetrics." de={b(2.5)} ate={b(7.5)} destaque={['LuvyMetrics']} centro />
        </div>
      </AbsoluteFill>

      {CAPS.map((c, i) => (
        <Sequence key={c.id} from={inicios[i]} durationInFrames={durCap(c)} layout="absolute-fill">
          <Janela c={c} dur={durCap(c)} />
          <Explica c={c} n={i + 1} dur={durCap(c)} />
        </Sequence>
      ))}

      {/* capítulos: pontinhos embaixo à esquerda */}
      {progresso && (
        <div style={{ position: 'absolute', left: colunaX(1) - 20, bottom: 66, display: 'flex', gap: 8, alignItems: 'center' }}>
          {CAPS.map((c, i) => (
            <span key={c.id} style={{ width: i === capAtual ? 34 : 10, height: 10, borderRadius: 5, background: i === capAtual ? COR.grad : i < capAtual ? 'rgba(255,255,255,.5)' : 'rgba(255,255,255,.16)' }} />
          ))}
        </div>
      )}

      <Sequence from={FIM_CAPS} layout="absolute-fill"><Final /></Sequence>

      {progresso && <div style={{ position: 'absolute', right: 40, bottom: 34, fontSize: 18, fontWeight: 500, color: 'rgba(247,239,245,.5)' }}>Telas reais do LuvyMetrics · dados de exemplo</div>}

      <Audio src={staticFile('trilha-tour.wav')} volume={0.8} />
      {inicios.map((f) => (
        <Sequence key={f} from={f - 8} durationInFrames={30}><Audio src={staticFile('sfx/whoosh.wav')} volume={0.35} /></Sequence>
      ))}
    </AbsoluteFill>
  )
}
