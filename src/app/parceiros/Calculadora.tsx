'use client'

import { useState } from 'react'

// 20% da mensalidade de cada plano (Revendedora R$ 67, Pro R$ 197)
const REV = 67 * 0.2
const PRO = 197 * 0.2
const brl = (n: number) => n.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL', maximumFractionDigits: n >= 1000 ? 0 : 2 })

export default function Calculadora() {
  const [rev, setRev] = useState(50)
  const [pro, setPro] = useState(5)
  const mes = rev * REV + pro * PRO
  return (
    <div className="pc-calc">
      <div className="pc-calc-ctl">
        <label htmlFor="pc-rev">No plano Revendedora (R$ 67): <strong>{rev}</strong> <small>{brl(REV)} cada</small></label>
        <input id="pc-rev" type="range" min={0} max={1000} step={5} value={rev} onChange={(e) => setRev(Number(e.target.value))} />
      </div>
      <div className="pc-calc-ctl">
        <label htmlFor="pc-pro">No plano Pro (R$ 197): <strong>{pro}</strong> <small>{brl(PRO)} cada</small></label>
        <input id="pc-pro" type="range" min={0} max={200} step={1} value={pro} onChange={(e) => setPro(Number(e.target.value))} />
      </div>
      <div className="pc-calc-out">
        <div><span>Por mês</span><strong>{brl(mes)}</strong></div>
        <div><span>Em 12 meses</span><strong>{brl(mes * 12)}</strong></div>
      </div>
      <p className="pc-calc-nota">Conta de exemplo, não é promessa. Você ganha 20% da mensalidade paga de qualquer plano: {brl(REV)} no Revendedora, {brl(PRO)} no Pro (site próprio com Pix e cartão e atendente IA). Teste grátis e mensalidade não paga não entram.</p>
    </div>
  )
}
