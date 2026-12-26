import { Fiado } from '../../(app)/fiado/Fiado'
import { hojeBr, type ParcelaCliente } from '@/lib/fiado'

export const dynamic = 'force-dynamic'
const dia = (n: number) => hojeBr(Date.now() + n * 86_400_000)

export default function PreviaFiado() {
  const p = (id: string, cliente: string, venda_numero: number, numero: number, de: number, valor: number, d: number): ParcelaCliente =>
    ({ id, cliente, whatsapp: `119000000${venda_numero % 100}`.slice(0, 11), venda_id: '', venda_numero, numero, de, valor, vence_em: dia(d), pago_em: null, forma_paga: null })
  const abertas = [p('1', 'Cliente Exemplo Um', 97, 2, 3, 63.3, -12), p('2', 'Cliente Exemplo Dois', 104, 1, 2, 89.9, -3), p('3', 'Cliente Exemplo Três', 118, 1, 1, 46.8, 0), p('4', 'Cliente Exemplo Quatro', 121, 1, 3, 40, 5), p('5', 'Cliente Exemplo Um', 97, 3, 3, 63.3, 18), p('6', 'Cliente Exemplo Dois', 104, 2, 2, 89.9, 27)]
  const pagas = [{ ...p('7', 'Cliente Exemplo Um', 97, 1, 3, 63.4, -43), pago_em: `${dia(-42)}T15:00:00Z`, forma_paga: 'pix' }, { ...p('8', 'Cliente Exemplo Quatro', 121, 0, 3, 30, -2), pago_em: `${dia(-2)}T15:00:00Z`, forma_paga: 'dinheiro' }]
  return (
    <>
      <div className="lv-top"><div><h1>Fiado</h1><p>Quem comprou para pagar depois, quando vence e o que está atrasado · dados de exemplo</p></div></div>
      <Fiado simular abertas={abertas} pagas={pagas} hoje={hojeBr()} loja="Amor & Cia" podeEditar />
    </>
  )
}
