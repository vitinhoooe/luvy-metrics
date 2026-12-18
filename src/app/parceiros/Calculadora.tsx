'use client'

import { useState } from 'react'

const POR_REVENDEDORA = 67 * 0.2 // 20% do plano Revendedora (R$ 67)
const brl = (n: number) => n.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL', maximumFractionDigits: n >= 1000 ? 0 : 2 })

export default function Calculadora() {
  const [n, setN] = useState(50)
  const mes = n * POR_REVENDEDORA
  return (
    <div className="pc-calc">
      <label htmlFor="pc-n">Revendedoras assinando pelo seu link: <strong>{n}</strong></label>
      <input id="pc-n" type="range" min={5} max={1000} step={5} value={n} onChange={(e) => setN(Number(e.target.value))} />
      <div className="pc-calc-out">
        <div><span>Por mês</span><strong>{brl(mes)}</strong></div>
        <div><span>Em 12 meses</span><strong>{brl(mes * 12)}</strong></div>
      </div>
      <p className="pc-calc-nota">Conta de exemplo, não é promessa: {brl(POR_REVENDEDORA)} por revendedora com a mensalidade paga, no mês. Teste grátis e mensalidade não paga não entram.</p>
    </div>
  )
}
