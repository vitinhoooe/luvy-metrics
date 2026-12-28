import Link from 'next/link'
import { Etiquetas } from '../../(app)/produtos/etiquetas/Etiquetas'
import { lojaExemplo, produtosExemplo } from '../exemplo'

export default async function PreviaEtiquetas({ searchParams }: { searchParams: Promise<{ ramo?: string }> }) {
  const { ramo } = await searchParams
  const produtos = produtosExemplo(ramo)
  return (
    <>
      <div className="lv-top"><div><h1>Etiquetas</h1><p><Link href="/previa/produtos">← Produtos</Link> · Código de barras e preço para colar na peça · dados de exemplo</p></div></div>
      <Etiquetas simular produtos={produtos} loja={lojaExemplo(ramo)} podeEditar inicial={produtos[0].id} />
    </>
  )
}
