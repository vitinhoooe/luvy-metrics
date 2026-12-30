'use client'
import { useActionState } from 'react'
import { Enviar, Mensagem } from '@/components/Enviar'
import { qtd } from '@/lib/formato'
import { dataCurta, diasAte, situacao, type Lote } from '@/lib/validade'
import { cuidarLote, informarValidade } from './acoes'

/** Na tela do produto: quantas unidades vencem em cada data. */
export function Validade({ id, estoque, lotes, hoje, podeEditar }: { id: string; estoque: number; lotes: Lote[]; hoje: string; podeEditar: boolean }) {
  const [estado, acao] = useActionState(informarValidade, null)
  const [feito, cuidar] = useActionState(cuidarLote, null)
  const semData = Math.max(0, estoque - lotes.reduce((s, l) => s + l.quantidade, 0))
  return (
    <>
      {lotes.length > 0 ? (
        <div className="lv-lista" style={{ marginBottom: 14 }}>
          {lotes.map((l) => {
            const s = situacao(diasAte(l.vence_em, hoje))
            return (
              <div key={l.id} style={{ flexWrap: 'wrap' }}>
                <span><strong>{dataCurta(l.vence_em)}</strong> · {qtd(l.quantidade, 'unidade', 'unidades')}</span>
                <span className={`lv-selo ${s.selo}`}>{s.texto}</span>
                {podeEditar && (
                  <form action={cuidar} className="fim lv-acoes">
                    <input type="hidden" name="lote" value={l.id} />
                    <input type="hidden" name="id" value={id} />
                    <button className="lv-btn sec pq" name="acao" value="baixar">Tirar do estoque</button>
                    <button className="lv-btn fant pq" name="acao" value="apagar">Apagar data</button>
                  </form>
                )}
              </div>
            )
          })}
        </div>
      ) : <p style={{ color: 'var(--dim)', fontSize: 14, marginBottom: 12 }}>Informe a data e o software avisa quando faltarem 60 dias.</p>}
      {lotes.length > 0 && semData > 0 && <p style={{ color: 'var(--dim)', fontSize: 13, marginBottom: 12 }}>{qtd(semData, 'unidade', 'unidades')} sem validade informada.</p>}
      <Mensagem estado={feito} />
      {estoque === 0 ? <p style={{ color: 'var(--dim)', fontSize: 13 }}>Sem estoque agora. Quando a mercadoria chegar, informe a validade em “Movimentar estoque”.</p> : semData > 0 && (
        <form action={acao} className="lv-form" key={lotes.map((l) => l.id + l.quantidade).join()}>
          <input type="hidden" name="id" value={id} />
          <fieldset disabled={!podeEditar} style={{ border: 0, display: 'grid', gap: 12 }}>
            <div className="linha">
              <div className="lv-campo"><label htmlFor="val-data">Vence em</label><input id="val-data" name="validade" type="date" className="lv-input" min="2020-01-01" max="2099-12-31" required /></div>
              <div className="lv-campo"><label htmlFor="val-qtd">Quantas unidades</label><input id="val-qtd" name="quantidade" className="lv-input mono" inputMode="numeric" defaultValue={semData} required /></div>
            </div>
            <Mensagem estado={estado} />
            <div><Enviar>Informar validade</Enviar></div>
          </fieldset>
        </form>
      )}
    </>
  )
}
