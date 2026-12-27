import { createClient } from '@/lib/supabase/server'
import { redirect } from 'next/navigation'
import { cookies } from 'next/headers'
import { COOKIE_PARCEIRO, parceiroValido } from '@/lib/prospeccao'
import type { Metadata } from 'next'
import { Sora, JetBrains_Mono } from 'next/font/google'
import LandingMosaik from './_landing/LandingMosaik'

const sora = Sora({ subsets: ['latin'], weight: ['400', '500', '600', '700'], variable: '--mk-sans' })
const mono = JetBrains_Mono({ subsets: ['latin'], weight: ['400', '500'], variable: '--mk-mono' })

export const metadata: Metadata = {
  title: 'LuvyMetrics — Loja online e controle de estoque para lojas de lingerie',
  description:
    'Site próprio com Pix e cartão pelo Mercado Pago, estoque único com a loja física e atendente virtual 24h. Para lojas de lingerie e moda íntima. Planos a partir de R$ 67 por mês, 7 dias grátis, sem cartão.',
}

// código do link de parceira (maria-bonitta-lingerie) → nome para a faixa de boas-vindas
const nomeDoCodigo = (c: string) => c.split('-').filter(Boolean).map((p) => p[0].toUpperCase() + p.slice(1)).join(' ')

export default async function Home({ searchParams }: { searchParams: Promise<{ utm_source?: string; utm_campaign?: string }> }) {
  // quem já está logado vai direto para o painel
  let logado = false
  try {
    const supabase = await createClient()
    const { data: { user } } = await supabase.auth.getUser()
    logado = !!user
  } catch {}
  if (logado) redirect('/painel')

  // quem chegou pelo link de uma distribuidora vê a faixa de indicação (o cookie vale 90 dias)
  const q = await searchParams
  const doLink = q.utm_source === 'parceiro' ? q.utm_campaign : undefined
  const codigo = (await cookies()).get(COOKIE_PARCEIRO)?.value ?? doLink
  const indicacao = parceiroValido(codigo) ? nomeDoCodigo(codigo) : undefined

  return <div className={`${sora.variable} ${mono.variable}`}><LandingMosaik fundo3d indicacao={indicacao} /></div>
}
