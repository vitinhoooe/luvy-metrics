import type { Metadata } from 'next'
import { exigirVendedora } from '@/lib/sessao'
import { pct } from '@/lib/equipe'
import { Pdv, type ProdPdv } from '../../(app)/vender/Pdv'
import { venderBalcao } from './acoes'

export const metadata: Metadata = { title: 'Vender' }

export default async function Balcao() {
  const { supabase, eu } = await exigirVendedora()
  if (!eu.liberada) return null
  const { data, error } = await supabase.rpc('equipe_produtos')
  const lista = ((data ?? []) as ProdPdv[]).map((p) => ({ ...p, preco: Number(p.preco) }))
  return (
    <>
      <div className="lv-top"><div><h1>Vender</h1><p>Cada venda baixa o estoque na hora.{Number(eu.desconto_max) > 0 ? ` Você pode dar até ${pct(eu.desconto_max)} de desconto.` : ''}</p></div></div>
      {error ? <p className="lv-msg erro" role="alert">Não deu para carregar os produtos agora. Atualize a página.</p>
        : <Pdv produtos={lista} caixaAberto podeEditar vendedora={{ descontoMax: Number(eu.desconto_max), vender: venderBalcao }} />}
    </>
  )
}
