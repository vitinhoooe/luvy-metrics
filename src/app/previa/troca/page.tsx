import Link from 'next/link'
import { Troca } from '../../(app)/vendas/[id]/troca/Troca'
import { produtosExemplo } from '../exemplo'

export default function PreviaTroca() {
  const produtos = produtosExemplo()
  return (
    <>
      <div className="lv-top"><div><h1>Troca da venda #128</h1><p><Link href="/previa/vendas">← Vendas</Link> · dados de exemplo</p></div></div>
      <Troca simular venda="" fiado={false} podeEditar produtos={produtos} itens={produtos.slice(0, 2).map((p, i) => ({ id: i + 1, produto_id: p.id, nome: p.nome, pode: 1, pago: p.preco }))} />
    </>
  )
}
