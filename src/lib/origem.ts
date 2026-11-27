import 'server-only'
import { headers } from 'next/headers'

/** Endereço do site para links de e-mail (confirmação, recuperar senha). */
export async function origem() {
  // em produção usa o domínio oficial: links de pagamento e e-mail nunca dependem do cabeçalho da requisição
  if (process.env.VERCEL_ENV === 'production' && process.env.NEXT_PUBLIC_SITE_URL) return process.env.NEXT_PUBLIC_SITE_URL.replace(/\/$/, '')
  const h = await headers()
  const host = h.get('x-forwarded-host') ?? h.get('host')
  if (host) {
    const proto = h.get('x-forwarded-proto') ?? (host.startsWith('localhost') ? 'http' : 'https')
    return `${proto}://${host}`
  }
  return process.env.NEXT_PUBLIC_SITE_URL ?? 'https://luvymetrics.com.br'
}
