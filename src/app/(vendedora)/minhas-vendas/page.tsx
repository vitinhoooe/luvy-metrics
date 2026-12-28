import type { Metadata } from 'next'
import { exigirVendedora } from '@/lib/sessao'
import { lerMes, type MinhaVenda } from '@/lib/equipe'
import { MinhasVendas } from './MinhasVendas'

export const metadata: Metadata = { title: 'Minhas vendas' }

export default async function PaginaMinhasVendas({ searchParams }: { searchParams: Promise<{ m?: string }> }) {
  const { supabase, eu } = await exigirVendedora()
  if (!eu.liberada) return null
  const mes = lerMes((await searchParams).m)
  const { data, error } = await supabase.rpc('equipe_minhas_vendas', { p_mes: `${mes}-01` })
  return (
    <>
      <div className="lv-top"><div><h1>Minhas vendas</h1><p>Suas vendas e sua comissão. Só você e a dona da loja veem.</p></div></div>
      {error ? <p className="lv-msg erro" role="alert">Não deu para carregar suas vendas agora. Atualize a página.</p>
        : <MinhasVendas mes={mes} vendas={((data ?? []) as MinhaVenda[]).map((v) => ({ ...v, total: Number(v.total), comissao: Number(v.comissao) }))} />}
    </>
  )
}
