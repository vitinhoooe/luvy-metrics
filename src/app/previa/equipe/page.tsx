import { Equipe } from '../../(app)/equipe/Equipe'
import { lerMes, mesAtual } from '@/lib/equipe'

export const dynamic = 'force-dynamic'

export default async function PreviaEquipe({ searchParams }: { searchParams: Promise<{ m?: string }> }) {
  const m = (id: string, nome: string, comissao: number, desconto_max: number, conectada: boolean, ativo = true) => ({ id, nome, comissao, desconto_max, conectada, ativo, convite_ate: null })
  return (
    <>
      <div className="lv-top"><div><h1>Equipe</h1><p>Quem vende com você, com acesso só para vender e a comissão do mês · dados de exemplo</p></div></div>
      <Equipe simular podeEditar loja="Amor & Cia" mes={lerMes((await searchParams).m)} atual={mesAtual()}
        membros={[m('a', 'Vendedora Exemplo Um', 5, 10, true), m('b', 'Vendedora Exemplo Dois', 4, 0, false), m('c', 'Vendedora Exemplo Três', 5, 5, false, false)]}
        resumos={{ a: { vendas: 34, total: 3980.4, comissao: 199.02 }, b: { vendas: 12, total: 1240, comissao: 49.6 } }} />
    </>
  )
}
