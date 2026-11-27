import Link from 'next/link'
import type { Metadata } from 'next'
import { exigirLoja } from '@/lib/sessao'
import { analisar, type Relatorio } from '@/lib/relatorio'
import { HistoricoVendas } from '@/components/HistoricoVendas'

export const metadata: Metadata = { title: 'Histórico de vendas' }

export default async function Historico() {
  const { supabase } = await exigirLoja()
  const { data, error } = await supabase.rpc('relatorio_vendas')
  return (
    <>
      <div className="lv-top">
        <div><h1>Histórico de vendas</h1><p>Semana, mês e ano comparados, os dias e horários que mais vendem e o que sai em cada época.</p></div>
        <div className="lv-acoes"><Link href="/vendas" className="lv-btn sec">Lista de vendas</Link></div>
      </div>
      {error || !data ? (
        <div className="lv-card lv-vazio"><h3>Não deu para carregar o histórico</h3><p>Tente de novo em instantes.</p></div>
      ) : (
        <HistoricoVendas a={analisar(data as Relatorio)} agora={new Date()} importar="/vendas/importar" />
      )}
    </>
  )
}
