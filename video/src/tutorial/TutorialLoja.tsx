// Tutorial: "Sua loja online pronta em 6 passos" (45 s, trilha própria e mesmo sistema do vídeo de produto).
// Telas reais do app (dados de exemplo). Sem narração: o texto conta o passo a passo.
import { Audio, Video } from '@remotion/media'
import { AbsoluteFill, Img, Sequence, interpolate, staticFile, useCurrentFrame } from 'remotion'
import { Palavras, Rotulo } from '../produto/Texto'
import { COR, EASE, TIPO, b, clamp, colunaX, fontFamily } from '../produto/sistema'

type Passo = { img: string; titulo: string; texto: string; destaque: string[] }
const PASSOS: Passo[] = [
  { img: 'identidade', titulo: 'Envie o logo e a capa.', texto: 'Vitrine online → Identidade da loja.', destaque: ['logo', 'capa'] },
  { img: 'cores', titulo: 'Escolha a cor da loja.', texto: 'São 8 cores. A vitrine inteira acompanha.', destaque: ['cor'] },
  { img: 'fotos', titulo: 'Coloque fotos nos produtos.', texto: 'Até 4 por produto, direto do celular.', destaque: ['fotos'] },
  { img: 'frete', titulo: 'Defina o frete por região.', texto: 'A cliente vê o valor ao digitar o CEP.', destaque: ['frete'] },
  { img: 'mp-conectar', titulo: 'Conecte o Mercado Pago.', texto: 'Cole o Access Token: Pix e cartão, pedido pago sozinho.', destaque: ['Mercado', 'Pago'] },
  { img: 'compartilhar', titulo: 'Ligue e mande o link.', texto: 'WhatsApp, bio do Instagram e QR no balcão.', destaque: ['link'] },
]
const INI = b(8)          // abertura: 4 s
const PASSO = b(12)       // cada passo: 6 s
const FIM = INI + PASSOS.length * PASSO // final: 4 s
export const DURACAO_TUTORIAL = FIM + b(10)

const Tela: React.FC<{ img: string; de: number }> = ({ img, de }) => {
  const f = useCurrentFrame() - de
  const entra = interpolate(f, [0, 10], [0, 1], { ...clamp, easing: EASE.entra })
  const sai = interpolate(f, [PASSO - 8, PASSO], [1, 0], { ...clamp, easing: EASE.sai })
  const zoom = interpolate(f, [0, PASSO], [1, 1.06], clamp)
  return (
    <div style={{ position: 'absolute', left: colunaX(6) + 20, top: 150, width: 900, height: 780, perspective: 1800, opacity: Math.min(entra, sai) }}>
      <div style={{
        width: '100%', height: '100%', borderRadius: 26, background: '#fbf8fa', display: 'grid', placeItems: 'center', overflow: 'hidden',
        boxShadow: '0 60px 140px rgba(0,0,0,.55), 0 0 0 1px rgba(255,255,255,.08), 0 0 120px rgba(214,60,160,.25)',
        transform: `rotateY(${interpolate(entra, [0, 1], [-18, -6])}deg) translateY(${interpolate(entra, [0, 1], [60, 0])}px) scale(${zoom})`,
      }}>
        <Img src={staticFile(`ajuda/${img}.webp`)} style={{ maxWidth: '92%', maxHeight: '88%', objectFit: 'contain', borderRadius: 14, boxShadow: '0 20px 50px rgba(40,10,40,.12)' }} />
      </div>
    </div>
  )
}

export const TutorialLoja: React.FC = () => {
  const frame = useCurrentFrame()
  const fundo = `radial-gradient(55% 60% at ${30 + Math.sin(frame / 120) * 10}% 40%, rgba(214,60,160,${0.16 + 0.04 * Math.sin((frame / 15) * Math.PI)}), transparent 70%), radial-gradient(50% 55% at 80% 75%, rgba(125,82,255,.14), transparent 70%)`
  const progresso = interpolate(frame, [INI, FIM], [0, 100], clamp)
  return (
    <AbsoluteFill style={{ backgroundColor: COR.fundo, overflow: 'hidden', fontFamily }}>
      <AbsoluteFill style={{ background: fundo }} />

      {/* abertura */}
      <AbsoluteFill style={{ alignItems: 'center', justifyContent: 'center', textAlign: 'center' }}>
        <div style={{ display: 'grid', gap: 18, justifyItems: 'center' }}>
          <Rotulo n="TUTORIAL" texto="LuvyMetrics" de={b(0.5)} ate={b(7.5)} />
          <Palavras texto="Sua loja online pronta" de={b(1)} ate={b(7.5)} destaque={['online']} centro />
          <Palavras texto="em 6 passos." de={b(2.5)} ate={b(7.5)} centro />
        </div>
      </AbsoluteFill>

      {/* passos */}
      {PASSOS.map((p, i) => {
        const de = INI + i * PASSO
        return (
          <Sequence key={p.img} from={de - 1} durationInFrames={PASSO + 2} layout="absolute-fill">
            <Tela img={p.img} de={1} />
            <div style={{ position: 'absolute', left: colunaX(1), top: 330, width: colunaX(6) - colunaX(1) - 40 }}>
              <Rotulo n={`${i + 1}/6`} texto="Passo" de={1} ate={PASSO - 4} />
              <Palavras texto={p.titulo} de={b(0.5)} ate={PASSO - 6} destaque={p.destaque} />
              <div style={{ height: 26 }} />
              <Palavras texto={p.texto} estilo="apoio" passo={2} de={b(2)} ate={PASSO - 6} />
            </div>
          </Sequence>
        )
      })}

      {/* barra de progresso dos passos */}
      {frame >= INI && frame < FIM && (
        <div style={{ position: 'absolute', left: colunaX(1), bottom: 70, width: 520, height: 6, borderRadius: 6, background: 'rgba(255,255,255,.12)', overflow: 'hidden' }}>
          <div style={{ width: `${progresso}%`, height: '100%', background: COR.grad }} />
        </div>
      )}

      {/* final: logo 3D, frase parada até o fim e fade suave (sem saída de texto) */}
      <Sequence from={FIM} layout="absolute-fill">
        <Final />
      </Sequence>

      <div style={{ position: 'absolute', right: 40, bottom: 34, fontSize: 18, fontWeight: 500, color: 'rgba(247,239,245,.5)' }}>Telas reais do LuvyMetrics · dados de exemplo</div>

      <Audio src={staticFile('trilha-tutorial.wav')} volume={0.85} />
      {PASSOS.map((_, i) => (
        <Sequence key={i} from={INI + i * PASSO - 8} durationInFrames={30}><Audio src={staticFile('sfx/whoosh.wav')} volume={0.4} /></Sequence>
      ))}
    </AbsoluteFill>
  )
}

const Final: React.FC = () => {
  const f = useCurrentFrame()
  const dur = DURACAO_TUTORIAL - FIM
  const entra = interpolate(f, [0, 24], [0, 1], { ...clamp, easing: EASE.entra })
  const sobe = (de: number) => ({
    opacity: interpolate(f, [de, de + 14], [0, 1], { ...clamp, easing: EASE.entra }),
    transform: `translateY(${interpolate(f, [de, de + 18], [26, 0], { ...clamp, easing: EASE.entra })}px)`,
  })
  const apaga = interpolate(f, [dur - 14, dur], [1, 0], clamp)
  return (
    <AbsoluteFill style={{ alignItems: 'center', justifyContent: 'center', opacity: apaga }}>
      <div style={{ position: 'absolute', inset: 0, opacity: 0.28 * entra }}>
        <Img src={staticFile('ajuda/vitrine.webp')} style={{ width: '100%', height: '100%', objectFit: 'cover', filter: 'blur(3px)', transform: `scale(${1.04 + f * 0.0006})` }} />
      </div>
      <div style={{ position: 'absolute', inset: 0, background: `radial-gradient(60% 65% at 50% 48%, rgba(11,7,16,.78), ${COR.fundo} 85%)` }} />
      <div style={{ position: 'relative', display: 'grid', justifyItems: 'center', textAlign: 'center', gap: 6 }}>
        <div style={{ ...sobe(0), transform: `${sobe(0).transform} scale(${interpolate(f, [0, 30], [0.85, 1], { ...clamp, easing: EASE.entra })})` }}>
          <Video src={staticFile('logo-3d.webm')} loop muted style={{ width: 230, height: 230 }} />
        </div>
        <div style={{ ...TIPO.titulo, fontSize: 84, color: COR.tinta, ...sobe(10) }}>
          Sua loja está <span style={{ backgroundImage: COR.grad, WebkitBackgroundClip: 'text', backgroundClip: 'text', color: 'transparent' }}>no ar.</span>
        </div>
        <div style={{ ...TIPO.apoio, color: COR.apagado, marginTop: 10, ...sobe(26) }}>
          Agora é mandar o link para as suas clientes.
        </div>
        <div style={{ marginTop: 26, fontWeight: 700, fontSize: 26, color: '#fff', padding: '16px 30px', borderRadius: 999, background: 'rgba(255,255,255,.08)', border: '1px solid rgba(255,255,255,.16)', ...sobe(40) }}>
          Dúvidas? Menu do Luvy → <span style={{ backgroundImage: COR.grad, WebkitBackgroundClip: 'text', backgroundClip: 'text', color: 'transparent' }}>Ajuda e tutoriais</span>
        </div>
      </div>
    </AbsoluteFill>
  )
}
