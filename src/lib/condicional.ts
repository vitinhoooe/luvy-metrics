import { brl } from './formato'
import { diaBr, diasAte, hojeBr } from './fiado'

export type ItemCondicional = { id: number; nome: string; quantidade: number; preco_unit: number; vendeu: number }
export type CondicionalCliente = {
  id: string; numero: number; cliente: string; whatsapp: string | null; volta_em: string; criado_em: string
  fechado_em: string | null; venda_id: string | null; itens: ItemCondicional[]
}

export const pecas = (c: CondicionalCliente) => c.itens.reduce((s, i) => s + i.quantidade, 0)
export const valorCondicional = (c: CondicionalCliente) => c.itens.reduce((s, i) => s + i.quantidade * i.preco_unit, 0)

/** Mensagem com a lista do que está com a cliente. A lojista confere antes de enviar. */
export function lembreteCondicional(c: CondicionalCliente, loja: string, hoje = hojeBr()) {
  const d = diasAte(c.volta_em, hoje)
  const quando = d < 0 ? `A volta era em ${diaBr(c.volta_em)}.` : d === 0 ? 'A volta é hoje.' : `A volta é até ${diaBr(c.volta_em)}.`
  return [
    `Oi, ${c.cliente.split(' ')[0]}! Aqui é da ${loja}. Você está com estas peças para provar:`, '',
    ...c.itens.map((i) => `${i.quantidade}x ${i.nome}: ${brl(i.preco_unit)}`), '',
    `${quando} Me avisa com quais você quer ficar?`,
  ].join('\n')
}
