import { NextResponse, type NextRequest } from 'next/server'
import { avisoValido, processarEvento, type Evento } from '@/lib/stripe'

// Aviso da Stripe (compra, renovação, falha de pagamento, cancelamento).
// Só aceita avisos assinados com STRIPE_WEBHOOK_SECRET. Erro → 500, e a Stripe tenta de novo.

export async function POST(req: NextRequest) {
  const segredo = process.env.STRIPE_WEBHOOK_SECRET ?? ''
  const corpo = await req.text()
  if (!avisoValido(corpo, req.headers.get('stripe-signature'), segredo)) {
    return NextResponse.json({ ok: false }, { status: 400 })
  }
  let ev: Evento
  try { ev = JSON.parse(corpo) } catch { return NextResponse.json({ ok: false }, { status: 400 }) }
  const site = (process.env.NEXT_PUBLIC_SITE_URL ?? req.nextUrl.origin).replace(/\/$/, '')
  try {
    const r = await processarEvento(ev, site)
    return NextResponse.json({ ok: true, r })
  } catch (e) {
    console.error('[stripe webhook]', ev.type, e instanceof Error ? e.message : e)
    return NextResponse.json({ ok: false }, { status: 500 })
  }
}
