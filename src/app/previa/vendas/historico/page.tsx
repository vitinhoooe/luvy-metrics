// Prévia do histórico de vendas, com dados de EXEMPLO (não é de nenhuma loja real).
import Link from 'next/link'
import { analisar, relatorioExemplo } from '@/lib/relatorio'
import { HistoricoVendas } from '@/components/HistoricoVendas'

export default function PreviaHistorico() {
  const agora = new Date('2026-11-26T15:00:00-03:00')
  return (
    <>
      <div className="lv-top">
        <div><h1>Histórico de vendas</h1><p>Semana, mês e ano comparados, os dias e horários que mais vendem e o que sai em cada época · dados de exemplo</p></div>
        <div className="lv-acoes"><Link href="/previa/vendas" className="lv-btn sec">Lista de vendas</Link></div>
      </div>
      <HistoricoVendas a={analisar(relatorioExemplo(agora))} agora={agora} importar="/previa/importar-vendas" />
    </>
  )
}
