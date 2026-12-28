import type { Metadata } from 'next'
import Nicho from '../_landing/Nicho'

export const metadata: Metadata = {
  title: 'Catálogo em link e controle de estoque para semijoias',
  description: 'Software para lojas e revendedoras de semijoias e acessórios: catálogo em link com Pix, estoque, etiqueta com código de barras e fiado. A partir de R$ 67 por mês, 7 dias grátis, sem cartão.',
  alternates: { canonical: '/semijoias' },
}

export default function Pagina() {
  return <Nicho ramo="semijoias" />
}
