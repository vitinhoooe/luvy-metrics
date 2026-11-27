import { NextResponse, type NextRequest } from 'next/server'
import { createClient } from '@/lib/supabase/server'

// link de confirmação de e-mail e de recuperar senha caem aqui.
// Os modelos de e-mail usam token_hash, que funciona em qualquer aparelho (o code só funciona no mesmo navegador do cadastro).
export async function GET(request: NextRequest) {
  const url = request.nextUrl
  const code = url.searchParams.get('code')
  const nextParam = url.searchParams.get('next') ?? '/painel'
  const next = nextParam.startsWith('/') && !nextParam.startsWith('//') ? nextParam : '/painel'

  if (code) {
    const supabase = await createClient()
    const { error } = await supabase.auth.exchangeCodeForSession(code)
    if (!error) return NextResponse.redirect(new URL(next, url.origin))
  }
  // convite (compra pela Stripe) e links com token_hash no modelo de e-mail do Supabase
  const tokenHash = url.searchParams.get('token_hash')
  const tipo = url.searchParams.get('type')
  if (tokenHash && (tipo === 'invite' || tipo === 'recovery' || tipo === 'signup' || tipo === 'email' || tipo === 'magiclink' || tipo === 'email_change')) {
    const supabase = await createClient()
    const { error } = await supabase.auth.verifyOtp({ token_hash: tokenHash, type: tipo })
    if (!error) return NextResponse.redirect(new URL(next, url.origin))
  }
  return NextResponse.redirect(new URL('/entrar?erro=link', url.origin))
}
