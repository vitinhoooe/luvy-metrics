import type { Metadata } from 'next'
import { exigirVendedora } from '@/lib/sessao'
import { CascaVendedora } from './Casca'
import '../app.css'

export const metadata: Metadata = { robots: { index: false } }

export default async function LayoutVendedora({ children }: { children: React.ReactNode }) {
  const { eu } = await exigirVendedora()
  return (
    <CascaVendedora loja={eu.loja.nome} nome={eu.nome}>
      {eu.liberada ? children : (
        <div className="lv-card lv-vazio"><h3>O acesso da loja está parado</h3><p>Fale com a dona da {eu.loja.nome} para liberar as vendas. Nada do que você já vendeu se perdeu.</p></div>
      )}
    </CascaVendedora>
  )
}
