import Link from 'next/link'
import { Etiquetas } from '../../(app)/produtos/etiquetas/Etiquetas'
import { PRODUTOS_EXEMPLO } from '../exemplo'

export default function PreviaEtiquetas() {
  return (
    <>
      <div className="lv-top"><div><h1>Etiquetas</h1><p><Link href="/previa/produtos">← Produtos</Link> · Código de barras e preço para colar na peça · dados de exemplo</p></div></div>
      <Etiquetas simular produtos={PRODUTOS_EXEMPLO} loja="Amor & Cia" podeEditar inicial="1" />
    </>
  )
}
