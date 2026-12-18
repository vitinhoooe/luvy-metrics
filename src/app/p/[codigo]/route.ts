import { NextResponse, type NextRequest } from 'next/server'
import { COOKIE_PARCEIRO, parceiroValido, registrarEvento } from '@/lib/prospeccao'

// Link de parceiro: luvymetrics.com.br/p/<codigo> → conta o clique, marca quem indicou e abre a landing.
// A loja criada depois fica ligada a esse parceiro (evento "p-<codigo>" na prospecção), e a Torre calcula a comissão.
const ROBO = /bot|crawl|spider|preview|facebookexternalhit|whatsapp|slack|telegram|discord|googleimageproxy|curl|wget/i

export async function GET(request: NextRequest, { params }: { params: Promise<{ codigo: string }> }) {
  const codigo = (await params).codigo.toLowerCase()
  const destino = new URL('/', request.nextUrl.origin)
  if (!parceiroValido(codigo)) return NextResponse.redirect(destino)

  destino.searchParams.set('utm_source', 'parceiro')
  destino.searchParams.set('utm_campaign', codigo)
  if (!ROBO.test(request.headers.get('user-agent') ?? '')) await registrarEvento(`p-${codigo}`, 'clique')

  const resposta = NextResponse.redirect(destino)
  // quem indicou primeiro fica com a indicação (um segundo link de parceiro não troca)
  if (!parceiroValido(request.cookies.get(COOKIE_PARCEIRO)?.value)) {
    resposta.cookies.set(COOKIE_PARCEIRO, codigo, { maxAge: 60 * 60 * 24 * 90, httpOnly: true, sameSite: 'lax', secure: true, path: '/' })
  }
  return resposta
}
