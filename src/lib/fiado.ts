// Contas do fiado: datas no fuso de Brasília e parcelas que fecham no centavo.
import { brl } from './formato'

export type Parcela = {
  id: string; numero: number; de: number; valor: number; vence_em: string
  pago_em: string | null; forma_paga: string | null
}
export type ParcelaCliente = Parcela & { venda_id: string; venda_numero: number; cliente: string; whatsapp: string | null }

export const MAX_PARCELAS = 12

/** Hoje em Brasília, AAAA-MM-DD. */
export const hojeBr = (agora = Date.now()) => new Date(agora - 3 * 3600_000).toISOString().slice(0, 10)

/** Mesmo dia, n meses depois (31/01 + 1 mês = 28 ou 29/02). */
export function somarMeses(iso: string, n: number) {
  const [a, m, d] = iso.split('-').map(Number)
  const ultimo = new Date(Date.UTC(a, m - 1 + n + 1, 0)).getUTCDate()
  return new Date(Date.UTC(a, m - 1 + n, Math.min(d, ultimo))).toISOString().slice(0, 10)
}

/** Divide em parcelas mensais. Os centavos que sobram vão para a primeira. */
export function dividir(valor: number, n: number, primeiro: string) {
  const cent = Math.round(valor * 100)
  const base = Math.floor(cent / n), sobra = cent - base * n
  return Array.from({ length: n }, (_, i) => ({ vence: somarMeses(primeiro, i), valor: (base + (i === 0 ? sobra : 0)) / 100 }))
}

export const diasAte = (iso: string, hoje = hojeBr()) => Math.round((Date.parse(iso) - Date.parse(hoje)) / 86_400_000)
export const diaBr = (iso: string) => iso.slice(0, 10).split('-').reverse().join('/')
export const nomeParcela = (p: { numero: number; de: number }) => (p.numero === 0 ? 'Entrada' : p.de === 1 ? 'Parcela única' : `Parcela ${p.numero} de ${p.de}`)

export function lembrete(p: ParcelaCliente, loja: string, hoje = hojeBr()) {
  const d = diasAte(p.vence_em, hoje)
  const quando = d < 0 ? `venceu em ${diaBr(p.vence_em)}` : d === 0 ? 'vence hoje' : `vence em ${diaBr(p.vence_em)}`
  const qual = p.de === 1 ? 'do valor' : `da parcela ${p.numero} de ${p.de}`
  return `Oi, ${p.cliente.split(' ')[0]}! Aqui é da ${loja}. Passando para lembrar ${qual} da sua compra: ${brl(p.valor)}, que ${quando}. Se já pagou, é só me avisar. Obrigada!`
}
