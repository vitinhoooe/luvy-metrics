// Prévia da tela de um produto (com fotos e descrição). Dados de exemplo, nada é gravado.
import Link from 'next/link'
import { hojeBr } from '@/lib/validade'
import { Validade } from '../../(app)/produtos/Validade'
import { FormMovimento } from '../../(app)/produtos/FormProduto'
import { FotosProduto } from '../../(app)/produtos/FotosProduto'

export default function PreviaProduto() {
  return (
    <>
      <div className="lv-top">
        <div><h1>Sutiã de renda com bojo</h1><p><Link href="/previa/produtos">← Produtos</Link> · dados de exemplo</p></div>
      </div>
      <div className="lv-grid c2" style={{ alignItems: 'start' }}>
        <div className="lv-card">
          <h2>Fotos na vitrine</h2>
          <FotosProduto simular produtoId="1" fotos={['/exemplo/gel-1.webp', '/exemplo/gel-2.webp']} podeEditar />
        </div>
        <div className="lv-card">
          <h2>Validade</h2>
          <Validade id="1" estoque={12} hoje={hojeBr()} podeEditar lotes={[{ id: 'a', vence_em: new Date(Date.parse(hojeBr()) - 2 * 86_400_000).toISOString().slice(0, 10), quantidade: 2 }, { id: 'b', vence_em: new Date(Date.parse(hojeBr()) + 40 * 86_400_000).toISOString().slice(0, 10), quantidade: 6 }]} />
        </div>
        <div className="lv-card"><h2>Movimentar estoque</h2><FormMovimento id="1" atual={12} podeEditar /></div>
        <div className="lv-card lv-form">
          <h2>Na vitrine</h2>
          <div className="lv-campo">
            <label htmlFor="descricao">Descrição na vitrine</label>
            <textarea id="descricao" rows={4} defaultValue={'Sutiã de renda com bojo e alças reguláveis.\nFecho nas costas com três posições. Lavar à mão, sem alvejante.'} />
            <small>Aparece quando a cliente toca no produto. Conte o tecido, os tamanhos e os cuidados.</small>
          </div>
          <label className="lv-check"><input type="checkbox" defaultChecked /><span>Mostrar na vitrine online</span></label>
          <label className="lv-check"><input type="checkbox" defaultChecked /><span>Destaque: aparece primeiro na vitrine, com selo</span></label>
        </div>
      </div>
    </>
  )
}
