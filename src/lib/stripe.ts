import 'server-only'
import { createHmac, timingSafeEqual } from 'node:crypto'
import { createServiceClient } from '@/lib/supabase/service'
import type { Plano } from '@/lib/planos'

// Assinatura do LuvyMetrics pela Stripe (Payment Links). Sem SDK: confere a assinatura do aviso
// com o segredo do webhook e usa só os dados do evento. Nenhuma chave da Stripe fica no navegador.

/** Confere o cabeçalho Stripe-Signature (t=...,v1=...) com o segredo do webhook. Tolerância: 5 min. */
export function avisoValido(corpo: string, cabecalho: string | null, segredo: string, agora = Date.now()) {
  if (!cabecalho || !segredo) return false
  const partes = Object.fromEntries(cabecalho.split(',').map((p) => p.split('=') as [string, string]))
  const t = Number(partes.t)
  if (!t || Math.abs(agora / 1000 - t) > 300) return false
  const esperado = createHmac('sha256', segredo).update(`${t}.${corpo}`).digest()
  return cabecalho.split(',').filter((p) => p.startsWith('v1=')).some((p) => {
    const v = Buffer.from(p.slice(3), 'hex')
    return v.length === esperado.length && timingSafeEqual(v, esperado)
  })
}

/** Qual plano foi comprado: metadata "plano" do Payment Link ou, se faltar, pelo valor pago (centavos). */
export function planoDaCompra(metadata: Record<string, string> | null | undefined, centavos: number | null | undefined): Plano | null {
  const m = metadata?.plano?.toLowerCase()
  if (m === 'revendedora' || m === 'starter' || m === 'pro' || m === 'business') return m
  if (centavos === 6700) return 'revendedora'
  if (centavos === 9700) return 'starter'
  if (centavos === 19700 || centavos === 29700) return 'pro'
  if (centavos === 197000) return 'business'
  return null
}

/** Plano pelo ID do preço da Stripe (STRIPE_PRICE_STARTER / _PRO / _BUSINESS). */
export function planoDoPreco(precoId: string | null | undefined): Plano | null {
  if (!precoId) return null
  if (precoId === process.env.STRIPE_PRICE_REVENDEDORA) return 'revendedora'
  if (precoId === process.env.STRIPE_PRICE_STARTER) return 'starter'
  if (precoId === process.env.STRIPE_PRICE_PRO) return 'pro'
  if (precoId === process.env.STRIPE_PRICE_BUSINESS) return 'business'
  return null
}

/** IDs dos preços comprados numa sessão de checkout. Precisa de STRIPE_SECRET_KEY (pode ser uma chave restrita só de leitura). */
async function precosDaSessao(sessaoId: string): Promise<string[]> {
  const chave = process.env.STRIPE_SECRET_KEY
  if (!chave || !/^cs_[\w]+$/.test(sessaoId)) return []
  const r = await fetch(`https://api.stripe.com/v1/checkout/sessions/${sessaoId}/line_items?limit=10`, {
    headers: { Authorization: `Bearer ${chave}` }, cache: 'no-store',
  })
  if (!r.ok) throw new Error(`STRIPE_${r.status} ao ler os itens da compra`)
  const j = (await r.json()) as { data?: { price?: { id?: string } | null }[] }
  return (j.data ?? []).map((i) => i.price?.id).filter((x): x is string => !!x)
}

const dias = (n: number) => new Date(Date.now() + n * 86400000).toISOString()
const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

type Sessao = {
  id: string; mode: 'payment' | 'subscription' | 'setup'; payment_status: string
  client_reference_id: string | null; customer: string | null; subscription: string | null
  customer_details?: { email?: string | null } | null; customer_email?: string | null
  metadata?: Record<string, string> | null; amount_total: number | null
}
type Fatura = { customer: string | null; subscription?: string | null; lines?: { data?: { period?: { end?: number } }[] } }
type AssinaturaStripe = { id: string; customer: string; status: string }
export type Evento = { id: string; type: string; data: { object: unknown } }

async function lojaDoEmail(email: string) {
  const s = createServiceClient()
  const { data } = await s.rpc('loja_por_email', { p_email: email })
  return (data as string | null) ?? null
}

/** Atualiza a compra (por e-mail) e a assinatura da loja, se a loja já existir. */
async function gravar(email: string | null, lojaId: string | null, d: { plano?: Plano; status: 'ativo' | 'atrasado' | 'cancelado'; pago_ate?: string | null; stripe_cliente?: string | null; stripe_assinatura?: string | null }) {
  const s = createServiceClient()
  const agora = new Date().toISOString()
  const campos = Object.fromEntries(Object.entries(d).filter(([, v]) => v !== undefined))
  if (email) {
    const { error } = d.plano
      ? await s.from('compras').upsert({ email, ...campos, atualizado_em: agora })
      : await s.from('compras').update({ ...campos, atualizado_em: agora }).eq('email', email)
    if (error) throw error
  }
  const loja = lojaId ?? (email ? await lojaDoEmail(email) : null)
  if (loja) {
    const { error } = await s.from('assinaturas').update({ ...campos, atualizado_em: agora }).eq('loja_id', loja)
    if (error) throw error
    // Revendedora não tem atendente IA: desliga a que ficou ligada no teste do Pro
    if (d.plano === 'revendedora') await s.from('lojas').update({ atendente_ativo: false }).eq('id', loja)
  }
  return loja
}

/** Compra nova: grava o plano e, se a pessoa ainda não tem conta, cria e manda o e-mail para criar a senha. */
async function compraConcluida(se: Sessao, site: string) {
  if (se.payment_status !== 'paid' && se.payment_status !== 'no_payment_required') return 'AGUARDANDO_PAGAMENTO'
  const email = (se.customer_details?.email ?? se.customer_email ?? '').trim().toLowerCase()
  // 1º pelo ID do preço (STRIPE_PRICE_*), 2º pela metadata "plano" do Payment Link, 3º pelo valor pago
  const plano = (await precosDaSessao(se.id)).map(planoDoPreco).find(Boolean) ?? planoDaCompra(se.metadata, se.amount_total)
  if (!email || !plano) throw new Error(`compra sem e-mail ou plano (${se.id})`)
  const anual = plano === 'business'
  const lojaRef = se.client_reference_id && uuid.test(se.client_reference_id) ? se.client_reference_id : null
  const loja = await gravar(email, lojaRef, {
    plano, status: 'ativo', pago_ate: dias(anual ? 366 : 32), stripe_cliente: se.customer, stripe_assinatura: se.subscription,
  })
  if (loja) return 'PLANO_ATUALIZADO'

  // sem loja: cria a conta (se não existir) e manda o convite para criar a senha
  const s = createServiceClient()
  const { error } = await s.auth.admin.inviteUserByEmail(email, {
    redirectTo: `${site}/auth/callback?next=/nova-senha`,
    data: { origem: 'stripe', plano },
  })
  if (error && !/already|registered|exists/i.test(error.message)) throw error
  return error ? 'CONTA_JA_EXISTE' : 'CONVITE_ENVIADO'
}

/** Processa um aviso da Stripe (já conferido). Idempotente: o mesmo evento não roda duas vezes. */
export async function processarEvento(ev: Evento, site: string) {
  const s = createServiceClient()
  const { error: dup } = await s.from('stripe_eventos').insert({ id: ev.id, tipo: ev.type })
  if (dup) return dup.code === '23505' ? 'REPETIDO' : Promise.reject(dup)
  try {
    switch (ev.type) {
      case 'checkout.session.completed':
      case 'checkout.session.async_payment_succeeded':
        return await compraConcluida(ev.data.object as Sessao, site)
      case 'invoice.paid': {
        const f = ev.data.object as Fatura
        const fim = f.lines?.data?.[0]?.period?.end
        return await porCliente(f.customer, { status: 'ativo', pago_ate: fim ? new Date((fim + 2 * 86400) * 1000).toISOString() : dias(32) })
      }
      case 'invoice.payment_failed':
        return await porCliente((ev.data.object as Fatura).customer, { status: 'atrasado' })
      case 'customer.subscription.deleted':
        return await porCliente((ev.data.object as AssinaturaStripe).customer, { status: 'cancelado' })
      default:
        return 'IGNORADO'
    }
  } catch (e) {
    // libera o evento para a Stripe tentar de novo
    await s.from('stripe_eventos').delete().eq('id', ev.id)
    throw e
  }
}

async function porCliente(cliente: string | null, d: { status: 'ativo' | 'atrasado' | 'cancelado'; pago_ate?: string }) {
  if (!cliente) return 'SEM_CLIENTE'
  const s = createServiceClient()
  const { data: c } = await s.from('compras').select('email').eq('stripe_cliente', cliente).maybeSingle()
  const { data: a } = await s.from('assinaturas').select('loja_id').eq('stripe_cliente', cliente).maybeSingle()
  if (!c && !a) return 'CLIENTE_DESCONHECIDO'
  await gravar(c?.email ?? null, a?.loja_id ?? null, d)
  return 'ATUALIZADO'
}

// link público do Payment Link do plano Revendedora (R$ 67/mês), usado se a variável de ambiente faltar
const LINK_REVENDEDORA = 'https://buy.stripe.com/eVq4gB3Xj9aCbJugOf0x203'

/** Link do Payment Link da Stripe para um plano, já com o e-mail e a loja (quem já tem conta). */
export function linkStripe(plano: Plano, extra?: { email?: string; loja?: string }) {
  const base = { revendedora: process.env.NEXT_PUBLIC_STRIPE_LINK_REVENDEDORA ?? LINK_REVENDEDORA, starter: process.env.NEXT_PUBLIC_STRIPE_LINK_STARTER, pro: process.env.NEXT_PUBLIC_STRIPE_LINK_PRO, business: process.env.NEXT_PUBLIC_STRIPE_LINK_BUSINESS }[plano]
  if (!base) return null
  const u = new URL(base)
  if (extra?.email) u.searchParams.set('prefilled_email', extra.email)
  if (extra?.loja) u.searchParams.set('client_reference_id', extra.loja)
  return u.toString()
}
