import type { NextConfig } from 'next'

// cabeçalhos de segurança em todas as páginas
const SEGURANCA = [
  // ninguém coloca o site dentro de outro (golpe de clique escondido)
  { key: 'Content-Security-Policy', value: "frame-ancestors 'none'; base-uri 'self'; form-action 'self' https://*.mercadopago.com.br https://*.stripe.com https://*.supabase.co" },
  { key: 'X-Frame-Options', value: 'DENY' },
  // o navegador não "adivinha" tipo de arquivo
  { key: 'X-Content-Type-Options', value: 'nosniff' },
  // não vaza o endereço completo (com tokens de pedido) para outros sites
  { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
  // câmera, microfone e localização desligados
  { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=(), payment=()' },
]

const nextConfig: NextConfig = {
  poweredByHeader: false, // não anuncia a tecnologia do site
  async headers() {
    return [{ source: '/:path*', headers: SEGURANCA }]
  },
  async redirects() {
    // endereços do app antigo continuam funcionando
    return [
      { source: '/login', destination: '/entrar', permanent: true },
      { source: '/dashboard', destination: '/painel', permanent: true },
      { source: '/onboarding', destination: '/comecar', permanent: true },
      { source: '/estoque', destination: '/produtos', permanent: true },
    ]
  },
  experimental: {
    serverActions: { bodySizeLimit: '4mb' }, // importação de planilha
    // troca de tela instantânea: o menu já carrega as telas antes do clique (prefetch) e elas ficam
    // guardadas no navegador por um tempo curto. Qualquer alteração (venda, produto, foto) limpa essa memória.
    staleTimes: { dynamic: 30, static: 60 },
  },
}

export default nextConfig
