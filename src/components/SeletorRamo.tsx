'use client'
import { useState } from 'react'
import { LISTA_RAMOS, RAMOS, type Ramo } from '@/lib/ramos'

/** Ramo da loja + categorias do ramo escolhido. As já marcadas continuam, mesmo que sejam de outro ramo. */
export function SeletorRamo({ inicial, marcadas = [] }: { inicial: Ramo; marcadas?: string[] }) {
  const [ramo, setRamo] = useState<Ramo>(inicial)
  const [sel, setSel] = useState<string[]>(marcadas)
  const opcoes = [...new Set([...RAMOS[ramo].categorias, ...sel])]
  return (
    <>
      <div className="lv-campo">
        <span className="lv-rotulo">Ramo da loja</span>
        <div className="lv-chips">
          {LISTA_RAMOS.map((r) => (
            <label key={r} className="lv-chip"><input type="radio" name="ramo" value={r} checked={ramo === r} onChange={() => setRamo(r)} />{RAMOS[r].nome}</label>
          ))}
        </div>
        <small>As categorias, os exemplos e a atendente virtual seguem o ramo.</small>
      </div>
      <div className="lv-campo">
        <span className="lv-rotulo">O que você vende?</span>
        <div className="lv-chips">
          {opcoes.map((c) => (
            <label key={c} className="lv-chip">
              <input type="checkbox" name="categorias" value={c} checked={sel.includes(c)} onChange={(e) => setSel(e.target.checked ? [...sel, c] : sel.filter((x) => x !== c))} />{c}
            </label>
          ))}
        </div>
      </div>
    </>
  )
}
