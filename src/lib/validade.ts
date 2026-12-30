// Validade dos produtos: contas de data no horário de Brasília. Datas sempre como "AAAA-MM-DD".

/** A partir de quantos dias antes de vencer o produto entra no aviso. */
export const AVISO_DIAS = 60

export type Lote = { id: string; vence_em: string; quantidade: number }
export type ItemValidade = Lote & {
  produto_id: string
  nome: string
  categoria: string | null
  custo: number
  preco: number
  preco_promocional: number | null
}

export const hojeBr = () => new Date(Date.now() - 3 * 3600_000).toISOString().slice(0, 10)
/** Dias até vencer. Negativo: já venceu. Zero: vence hoje (ainda vale). */
export const diasAte = (ymd: string, hoje: string) => Math.round((Date.parse(`${ymd}T00:00:00Z`) - Date.parse(`${hoje}T00:00:00Z`)) / 86_400_000)
export const dataCurta = (ymd: string) => ymd.split('-').reverse().join('/')
/** Aceita só uma data que existe de verdade (31/02 não passa). */
export function lerData(v: unknown): string | null {
  const s = String(v ?? '').trim()
  if (!/^\d{4}-\d{2}-\d{2}$/.test(s)) return null
  const d = new Date(`${s}T00:00:00Z`)
  return Number.isNaN(d.getTime()) || d.toISOString().slice(0, 10) !== s ? null : s
}

export function situacao(dias: number): { texto: string; cor: 'vermelho' | 'amarelo' | 'verde'; selo: 'erro' | 'alerta' | 'ok' } {
  if (dias < 0) return { texto: dias === -1 ? 'venceu ontem' : `venceu há ${-dias} dias`, cor: 'vermelho', selo: 'erro' }
  if (dias === 0) return { texto: 'vence hoje', cor: 'vermelho', selo: 'erro' }
  const texto = dias === 1 ? 'vence amanhã' : `vence em ${dias} dias`
  if (dias <= 15) return { texto, cor: 'vermelho', selo: 'erro' }
  return dias <= AVISO_DIAS ? { texto, cor: 'amarelo', selo: 'alerta' } : { texto, cor: 'verde', selo: 'ok' }
}
