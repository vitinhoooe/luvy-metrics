// PRÉVIA VISUAL (só em desenvolvimento): o que a vendedora vê, com dados de exemplo.
import { notFound } from 'next/navigation'
import { previaLiberada } from '@/lib/previa'
import { lerMes, mesAtual } from '@/lib/equipe'
import { CascaVendedora } from '../(vendedora)/Casca'
import { MinhasVendas } from '../(vendedora)/minhas-vendas/MinhasVendas'
import { Pdv } from '../(app)/vender/Pdv'
import { produtosExemplo } from '../previa/exemplo'
import '../app.css'

export default async function PreviaBalcao({ searchParams }: { searchParams: Promise<{ v?: string; m?: string }> }) {
  if (!previaLiberada()) notFound()
  const { v, m } = await searchParams
  const mes = lerMes(m)
  const venda = (numero: number, dia: number, total: number, x = {}) => ({ id: String(numero), numero, criado_em: `${mesAtual()}-0${dia}T15:20:00Z`, total, forma: 'pix', cancelada: false, troca: false, comissao: Math.round(total * 5) / 100, ...x })
  return (
    <CascaVendedora loja="Amor & Cia" nome="Vendedora Exemplo" previa>
      {v === 'vendas' ? (
        <>
          <div className="lv-top"><div><h1>Minhas vendas</h1><p>Suas vendas e sua comissão · dados de exemplo</p></div></div>
          <MinhasVendas previa mes={mes} vendas={mes === mesAtual() ? [venda(131, 4, 189.8), venda(130, 3, -49.9, { troca: true }), venda(128, 2, 79.9, { cancelada: true }), venda(125, 1, 249.7)] : []} />
        </>
      ) : (
        <>
          <div className="lv-top"><div><h1>Vender</h1><p>Cada venda baixa o estoque na hora. Você pode dar até 10% de desconto.</p></div></div>
          <Pdv produtos={produtosExemplo()} caixaAberto podeEditar simular vendedora={{ descontoMax: 10 }} />
        </>
      )}
    </CascaVendedora>
  )
}
