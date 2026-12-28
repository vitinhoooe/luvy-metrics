import { Condicional } from '../../(app)/condicional/Condicional'
import { hojeBr } from '@/lib/fiado'
import type { CondicionalCliente } from '@/lib/condicional'

export const dynamic = 'force-dynamic'
const dia = (n: number) => hojeBr(Date.now() + n * 86_400_000)

export default function PreviaCondicional() {
  const c = (numero: number, cliente: string, volta: number, itens: [string, number, number, number?][], fechada = false): CondicionalCliente => ({
    id: String(numero), numero, cliente, whatsapp: '11900000000', volta_em: dia(volta), criado_em: `${dia(volta - 5)}T15:00:00Z`,
    fechado_em: fechada ? `${dia(volta)}T15:00:00Z` : null, venda_id: null,
    itens: itens.map(([nome, quantidade, preco_unit, vendeu = 0], i) => ({ id: numero * 10 + i, nome, quantidade, preco_unit, vendeu })),
  })
  return (
    <>
      <div className="lv-top"><div><h1>Condicional</h1><p>O que saiu para a cliente provar, quando volta e o que virou venda · dados de exemplo</p></div></div>
      <Condicional simular hoje={hojeBr()} loja="Amor & Cia" podeEditar
        abertas={[c(14, 'Cliente Exemplo Um', -2, [['Body de renda · Preto · M', 1, 79.9], ['Pijama de cetim curto · Rosé · M', 1, 89.9]]), c(15, 'Cliente Exemplo Dois', 0, [['Sutiã de renda com bojo · Nude · G', 2, 49.9]]), c(16, 'Cliente Exemplo Três', 4, [['Camisola longa · Vinho · P', 1, 99.9], ['Robe de cetim · Preto · Único', 1, 119.9], ['Kit 3 calcinhas básicas', 1, 12.9]])]}
        fechadas={[c(13, 'Cliente Exemplo Quatro', -4, [['Body de renda · Vermelho · P', 1, 79.9, 1], ['Camisola longa · Preto · P', 1, 99.9, 0]], true)]} />
    </>
  )
}
