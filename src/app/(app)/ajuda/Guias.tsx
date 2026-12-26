import Link from 'next/link'
import { GRUPOS_AJUDA, GUIAS, type Guia } from '@/lib/ajuda'

// na prévia (sem login) os links vão para as telas de exemplo
const PREVIA: Record<string, string> = {
  '/painel': '/previa', '/produtos/importar': '/previa/importar', '/produtos': '/previa/produto', '/vitrine': '/previa/vitrine',
  '/vitrine#mercadopago': '/previa/vitrine?mp=0#mercadopago', '/pedidos/conciliar': '/previa/conciliar', '/vender': '/previa/vender', '/produtos/etiquetas': '/previa/etiquetas', '/fiado': '/previa/fiado', '/vendas': '/previa/vendas',
  '/pedidos': '/previa/pedidos', '/atendente': '/previa/atendente', '/vendas/importar': '/previa/importar-vendas', '/repor': '/previa/repor',
}
export const rotaAjuda = (previa: boolean, slug?: string) => `${previa ? '/previa' : ''}/ajuda${slug ? `/${slug}` : ''}`
const rotaTela = (previa: boolean, href: string) => (previa ? PREVIA[href] ?? '/previa' : href)

export function ListaGuias({ previa = false }: { previa?: boolean }) {
  const grupos = Object.keys(GRUPOS_AJUDA) as Guia['grupo'][]
  const comVideo = GUIAS.find((g) => g.video)
  return (
    <>
      {comVideo && (
        <Link href={rotaAjuda(previa, comVideo.slug)} className="lv-card lv-ajuda-destaque">
          <span className="lv-ajuda-play" aria-hidden>▶</span>
          <span><strong>Comece por aqui: {comVideo.titulo.toLowerCase()}</strong><small>Vídeo curto + passo a passo com as telas do app · {comVideo.tempo}</small></span>
        </Link>
      )}
      {grupos.map((gr) => (
        <section key={gr} className="lv-ajuda-grupo">
          <h2>{GRUPOS_AJUDA[gr]}</h2>
          <div className="lv-ajuda-grade">
            {GUIAS.filter((g) => g.grupo === gr).map((g) => (
              <Link key={g.slug} href={rotaAjuda(previa, g.slug)} className="lv-card lv-ajuda-item">
                <strong>{g.titulo}</strong>
                <span>{g.resumo}</span>
                <small>{g.passos.length} passos · {g.tempo}{g.video ? ' · com vídeo' : ''}</small>
              </Link>
            ))}
          </div>
        </section>
      ))}
      <p className="lv-ajuda-rodape">Não achou o que precisava? Fale com a gente pelo WhatsApp de suporte em Planos.</p>
    </>
  )
}

export function VerGuia({ g, previa = false }: { g: Guia; previa?: boolean }) {
  const i = GUIAS.findIndex((x) => x.slug === g.slug)
  const proximo = GUIAS[i + 1]
  return (
    <article className="lv-guia-ajuda">
      <div className="lv-guia-ajuda-topo">
        <span className="lv-selo">{GRUPOS_AJUDA[g.grupo]} · {g.tempo}</span>
        <Link href={rotaTela(previa, g.tela.href)} className="lv-btn pq">{g.tela.nome} →</Link>
      </div>
      {g.video && (
        <div className="lv-guia-video">
          <video src={g.video} controls preload="metadata" playsInline poster={g.video.replace('.mp4', '-capa.jpg')} />
        </div>
      )}
      <ol className="lv-guia-passos">
        {g.passos.map((p, k) => (
          <li key={k}>
            <span className="num" aria-hidden>{k + 1}</span>
            <div>
              <h3>{p.titulo}</h3>
              <p>{p.texto}</p>
              {p.dica && <p className="dica"><b>Dica:</b> {p.dica}</p>}
              {p.img && <img src={p.img} alt={`Tela: ${p.titulo}`} loading="lazy" />}
            </div>
          </li>
        ))}
      </ol>
      <div className="lv-guia-fim">
        <Link href={rotaTela(previa, g.tela.href)} className="lv-btn">{g.tela.nome}</Link>
        {proximo && <Link href={rotaAjuda(previa, proximo.slug)} className="lv-btn sec">Próximo: {proximo.titulo}</Link>}
        <Link href={rotaAjuda(previa)} className="lv-btn fant">Todos os tutoriais</Link>
      </div>
    </article>
  )
}
