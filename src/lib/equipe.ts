/** Acesso de vendedora e comissão: tipos e contas usados no servidor e na tela. */
export type Membro = { id: string; nome: string; comissao: number; desconto_max: number; ativo: boolean; conectada: boolean; convite_ate: string | null }
export type Resumo = { vendas: number; total: number; comissao: number }
export type VendedoraAtual = {
  id: string; nome: string; comissao: number; desconto_max: number; liberada: boolean
  loja: { nome: string; cidade: string; uf: string; whatsapp: string | null }
}
export type MinhaVenda = { id: string; numero: number; criado_em: string; total: number; forma: string; cancelada: boolean; troca: boolean; comissao: number }

/** Mês atual em São Paulo: "2026-12". */
export const mesAtual = (agora = Date.now()) => new Date(agora - 3 * 3600_000).toISOString().slice(0, 7)
export const lerMes = (v: unknown) => (typeof v === 'string' && /^20\d{2}-(0[1-9]|1[0-2])$/.test(v) && v <= mesAtual() ? v : mesAtual())
export function mudarMes(m: string, n: number) {
  const [a, b] = m.split('-').map(Number)
  return new Date(Date.UTC(a, b - 1 + n, 1)).toISOString().slice(0, 7)
}
export const nomeMes = (m: string) => new Date(`${m}-15T12:00:00Z`).toLocaleDateString('pt-BR', { month: 'long', year: 'numeric', timeZone: 'UTC' })
export const pct = (n: number) => `${Number(n).toLocaleString('pt-BR', { maximumFractionDigits: 2 })}%`
export const TOKEN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i
