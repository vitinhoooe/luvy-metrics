import { brl } from './formato'
import { diaBr, nomeParcela, type Parcela } from './fiado'

export type DadosRecibo = {
  loja: { nome: string; cidade: string; uf: string; whatsapp: string | null }
  numero: number
  criado_em: string
  itens: { nome: string; quantidade: number; preco_unit: number }[]
  subtotal: number
  desconto: number
  /** crédito do que voltou, quando a venda é uma troca (total negativo = devolvido à cliente) */
  credito?: number
  total: number
  forma: string
  cliente: string | null
  whatsapp: string | null
  parcelas: Parcela[]
  cancelada: boolean
}

/** Data com ano: recibo se guarda. */
export const dataRecibo = (iso: string) =>
  new Date(iso).toLocaleString('pt-BR', { timeZone: 'America/Sao_Paulo', day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' }).replace(',', '')

export const zapBonito = (n: string) => {
  const d = n.replace(/\D/g, '').replace(/^55(?=\d{10,11}$)/, '')
  return d.length < 10 ? n : `(${d.slice(0, 2)}) ${d.slice(2, -4)}-${d.slice(-4)}`
}

/** O mesmo recibo em texto, para mandar no WhatsApp. */
export function reciboTexto(r: DadosRecibo) {
  return [
    `*${r.loja.nome}*`,
    `Recibo da compra #${r.numero} · ${dataRecibo(r.criado_em)}`,
    '',
    ...r.itens.map((i) => `${i.quantidade}x ${i.nome}: ${brl(i.quantidade * i.preco_unit)}`),
    ...(r.desconto > 0 ? [`Desconto: -${brl(r.desconto)}`] : []),
    ...(r.credito ? [`Crédito da troca: -${brl(r.credito)}`] : []),
    r.total < 0 ? `*Devolvido à cliente: ${brl(-r.total)}*` : `*Total: ${brl(r.total)}*`,
    `Pagamento: ${r.forma}`,
    ...(r.parcelas.length ? ['', ...r.parcelas.map((p) => `${nomeParcela(p)}: ${brl(p.valor)} ${p.pago_em ? '(paga)' : `até ${diaBr(p.vence_em)}`}`)] : []),
    '',
    'Obrigada pela compra! Recibo sem valor fiscal.',
  ].join('\n')
}
