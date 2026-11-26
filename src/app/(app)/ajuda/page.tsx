import type { Metadata } from 'next'
import { exigirLoja } from '@/lib/sessao'
import { ListaGuias } from './Guias'

export const metadata: Metadata = { title: 'Ajuda e tutoriais' }

export default async function Ajuda() {
  await exigirLoja()
  return (
    <>
      <div className="lv-top"><div><h1>Ajuda e tutoriais</h1><p>Passo a passo com as telas do Luvy: da planilha ao primeiro pedido pago.</p></div></div>
      <ListaGuias />
    </>
  )
}
