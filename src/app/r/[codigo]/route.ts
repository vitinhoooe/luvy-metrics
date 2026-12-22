import { NextResponse, type NextRequest } from 'next/server'
import { COOKIE_REF, codigoValido, registrarEvento } from '@/lib/prospeccao'

// Link rastreado da prospecção: luvymetrics.com.br/r/<codigo> → conta o clique, lembra o código e abre a landing.
const ROBO = /bot|crawl|spider|preview|facebookexternalhit|whatsapp|slack|telegram|discord|googleimageproxy|curl|wget/i

export async function GET(request: NextRequest, { params }: { params: Promise<{ codigo: string }> }) {
  const codigo = (await params).codigo.toLowerCase()
  // ?d=p: e-mail de parceria abre a página dos parceiros em vez da landing
  const destino = new URL(request.nextUrl.searchParams.get('d') === 'p' ? '/parceiros' : '/', request.nextUrl.origin)
  if (!codigoValido(codigo)) return NextResponse.redirect(destino)

  destino.searchParams.set('utm_source', 'prospeccao')
  destino.searchParams.set('utm_campaign', codigo)
  // pré-visualização de link (WhatsApp, Gmail, antivírus) não conta como clique
  if (!ROBO.test(request.headers.get('user-agent') ?? '')) await registrarEvento(codigo, 'clique')

  const resposta = NextResponse.redirect(destino)
  resposta.cookies.set(COOKIE_REF, codigo, { maxAge: 60 * 60 * 24 * 30, httpOnly: true, sameSite: 'lax', secure: true, path: '/' })
  return resposta
}
