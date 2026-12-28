import type { Metadata } from 'next'
import Nicho from '../_landing/Nicho'

export const metadata: Metadata = {
  title: 'Catálogo em link e controle de estoque para maquiagem',
  description: 'Software para lojas e revendedoras de maquiagem e cosméticos: catálogo em link com Pix, aviso de estoque baixo, vendas e fiado. A partir de R$ 67 por mês, 7 dias grátis, sem cartão.',
  alternates: { canonical: '/maquiagem' },
}

export default function Pagina() {
  return <Nicho ramo="maquiagem" />
}
