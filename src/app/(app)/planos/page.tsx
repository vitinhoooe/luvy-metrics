import type { Metadata } from 'next'
import { exigirLoja } from '@/lib/sessao'
import { data, qtd } from '@/lib/formato'
import { diasRestantesTeste, emDia, PLANOS } from '@/lib/planos'
import { linkStripe } from '@/lib/stripe'
import { TabelaPlanos } from './TabelaPlanos'

export const metadata: Metadata = { title: 'Planos' }

export default async function Planos() {
  const { assinatura, loja, user } = await exigirLoja()
  const extra = { email: user.email ?? undefined, loja: loja.id }
  const stripe = { revendedora: linkStripe('revendedora', extra), starter: linkStripe('starter', extra), pro: linkStripe('pro', extra), business: linkStripe('business', extra) }
  const wpp = process.env.NEXT_PUBLIC_WPP_SUPORTE?.replace(/\D/g, '')

  return (
    <>
      <div className="lv-top">
        <div>
          <h1>Planos</h1>
          <p>
            {assinatura.status === 'teste'
              ? emDia(assinatura) ? `Você está no teste do Pro: ${qtd(diasRestantesTeste(assinatura), 'dia restante', 'dias restantes')} (até ${data(assinatura.teste_ate)}).` : 'Seu teste terminou. Seus dados estão guardados.'
              : `Plano atual: ${PLANOS[assinatura.plano].nome}${assinatura.pago_ate ? ` · pago até ${data(assinatura.pago_ate)}` : ''}`}
          </p>
        </div>
      </div>
      {process.env.NEXT_PUBLIC_STRIPE_PORTAL && assinatura.status !== 'teste' && (
        <p style={{ marginBottom: 14 }}><a className="lv-btn sec" href={process.env.NEXT_PUBLIC_STRIPE_PORTAL} target="_blank" rel="noopener noreferrer">Gerenciar assinatura (cartão, faturas, cancelar)</a></p>
      )}
      <TabelaPlanos assinatura={assinatura} loja={loja.nome} wpp={wpp} stripe={stripe} />
    </>
  )
}
