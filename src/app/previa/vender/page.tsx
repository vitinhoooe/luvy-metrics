import { Pdv } from '../../(app)/vender/Pdv'
import { produtosExemplo } from '../exemplo'

export default async function PreviaVender({ searchParams }: { searchParams: Promise<{ ramo?: string }> }) {
  const produtos = produtosExemplo((await searchParams).ramo)
  return (
    <>
      <div className="lv-top"><div><h1>Vender na loja</h1><p>Cada venda baixa o estoque na hora.</p></div></div>
      <Pdv produtos={produtos} caixaAberto podeEditar simular fiado equipe={[{ id: 'a', nome: 'Vendedora Exemplo Um' }, { id: 'b', nome: 'Vendedora Exemplo Dois' }]} />
    </>
  )
}
