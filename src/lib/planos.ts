// Fonte única da verdade: o que cada plano libera.
// Para mudar um plano, edite só este arquivo.

export type Plano = 'revendedora' | 'starter' | 'pro' | 'business'
export type Status = 'teste' | 'ativo' | 'atrasado' | 'cancelado'

export type Assinatura = {
  plano: Plano
  status: Status
  teste_ate: string
  pago_ate: string | null
}

export const PLANOS: Record<Plano, { nome: string; preco: string; periodo: string; nota?: string }> = {
  // para quem revende (sacoleira): vitrine com Pix, estoque e clientes, até LIMITE_PRODUTOS produtos e sem atendente IA
  revendedora: { nome: 'Revendedora', preco: '67', periodo: '/mês', nota: 'Até 200 produtos. Sem fidelidade.' },
  starter: { nome: 'Starter', preco: '97', periodo: '/mês' },
  // preço de lançamento: R$ 197 garantido por 12 meses para quem assinar no lançamento; depois, R$ 297.
  // quem assinar no lançamento mantém 197 por 12 meses (o preço fica no Payment Link da Stripe: quem assinou a R$ 197 continua nele).
  pro: { nome: 'Pro', preco: '197', periodo: '/mês', nota: 'Preço de lançamento (depois R$ 297). Garantido por 12 meses para quem assinar agora.' },
  business: { nome: 'Business', preco: '1.970', periodo: '/ano', nota: 'Equivale a R$ 164 por mês' },
}

export const RECURSOS = {
  catalogo: ['revendedora', 'starter', 'pro', 'business'],
  importar: ['revendedora', 'starter', 'pro', 'business'],
  // registrar venda (WhatsApp, Instagram); o canal 'loja física' e o caixa do dia ficam no recurso caixa
  pdv: ['revendedora', 'starter', 'pro', 'business'],
  // loja física: abrir/fechar caixa e venda no balcão (fora do Revendedora para ele não substituir o Starter)
  caixa: ['starter', 'pro', 'business'],
  // acesso de vendedora e comissão (o banco confere a mesma lista em equipe_liberada)
  equipe: ['starter', 'pro', 'business'],
  calculadora: ['revendedora', 'starter', 'pro', 'business'],
  radar: ['revendedora', 'starter', 'pro', 'business'],
  espiao: ['revendedora', 'starter', 'pro', 'business'],
  vitrine: ['revendedora', 'pro', 'business'],
  atendenteIA: ['pro', 'business'],
  telegram: ['pro', 'business'],
  whatsappBeta: ['pro', 'business'],
  setupGuiado: ['business'],
} as const satisfies Record<string, readonly Plano[]>

export type Recurso = keyof typeof RECURSOS

// limites mensais de IA (calibrar com o custo real medido)
export const LIMITES: Record<Plano, { copiloto: number; atendente: number; importacoesIA: number }> = {
  revendedora: { copiloto: 30, atendente: 0, importacoesIA: 10 },
  starter: { copiloto: 50, atendente: 0, importacoesIA: 30 },
  pro: { copiloto: 300, atendente: 500, importacoesIA: 60 },
  business: { copiloto: 600, atendente: 500, importacoesIA: 120 },
}

/** Máximo de produtos ativos por plano (null = sem limite). Revendedora tem limite para não substituir o Starter. */
export const LIMITE_PRODUTOS: Record<Plano, number | null> = { revendedora: 200, starter: null, pro: null, business: null }

const DIA = 86_400_000
const TOLERANCIA_ATRASO = 3 * DIA

/** Está em dia? (teste no prazo, ativo, ou atrasado dentro da tolerância) */
export function emDia(a: Assinatura, agora = Date.now()): boolean {
  if (a.status === 'teste') return new Date(a.teste_ate).getTime() > agora
  if (a.status === 'ativo') return true
  if (a.status === 'atrasado') {
    const base = a.pago_ate ? new Date(a.pago_ate).getTime() : agora
    return base + TOLERANCIA_ATRASO > agora
  }
  return false
}

export function pode(a: Assinatura, r: Recurso): boolean {
  return emDia(a) && (RECURSOS[r] as readonly string[]).includes(a.plano)
}

export function diasRestantesTeste(a: Assinatura, agora = Date.now()): number {
  return Math.max(0, Math.ceil((new Date(a.teste_ate).getTime() - agora) / DIA))
}
