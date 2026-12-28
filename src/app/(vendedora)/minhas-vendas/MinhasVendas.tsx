import Link from 'next/link'
import { brl, dataHora, qtd } from '@/lib/formato'
import { nomeForma } from '@/lib/constantes'
import { mesAtual, mudarMes, nomeMes, type MinhaVenda } from '@/lib/equipe'

export function MinhasVendas({ vendas, mes, previa }: { vendas: MinhaVenda[]; mes: string; previa?: boolean }) {
  const valem = vendas.filter((v) => !v.cancelada)
  const soma = (f: (v: MinhaVenda) => number) => valem.reduce((s, v) => s + f(v), 0)
  const base = previa ? '/previa-balcao?v=vendas&m=' : '/minhas-vendas?m='
  return (
    <>
      <div className="lv-equipe-mes">
        <Link className="lv-btn sec pq" href={base + mudarMes(mes, -1)} aria-label="Mês anterior">←</Link>
        <strong>{nomeMes(mes)}</strong>
        {mes < mesAtual() && <Link className="lv-btn sec pq" href={base + mudarMes(mes, 1)} aria-label="Próximo mês">→</Link>}
      </div>
      <div className="lv-grid c2" style={{ marginBottom: 14 }}>
        <div className="lv-kpi"><span>Você vendeu</span><strong>{brl(soma((v) => v.total))}</strong><small>{qtd(valem.filter((v) => !v.troca).length, 'venda', 'vendas')}</small></div>
        <div className="lv-kpi"><span>Sua comissão</span><strong>{brl(soma((v) => v.comissao))}</strong><small>já com trocas e cancelamentos</small></div>
      </div>
      {vendas.length === 0 ? <div className="lv-card lv-vazio"><h3>Nenhuma venda neste mês</h3></div> : (
        <div className="lv-tabela-wrap">
          <table className="lv-tabela">
            <thead><tr><th>Venda</th><th className="esconde-cel">Pagamento</th><th className="dir">Total</th><th className="dir">Comissão</th></tr></thead>
            <tbody>{vendas.map((v) => (
              <tr key={v.id} style={{ opacity: v.cancelada ? 0.5 : 1 }}>
                <td><Link className="nome" href={previa ? '/previa/recibo' : `/minhas-vendas/${v.id}`}>#{v.numero}</Link><div className="sub">{dataHora(v.criado_em)}{v.troca ? ' · troca' : ''}{v.cancelada ? ' · cancelada' : ''}</div></td>
                <td className="esconde-cel">{nomeForma(v.forma)}</td>
                <td className="dir">{brl(v.total)}</td>
                <td className="dir">{v.cancelada ? '—' : brl(v.comissao)}</td>
              </tr>
            ))}</tbody>
          </table>
        </div>
      )}
    </>
  )
}
