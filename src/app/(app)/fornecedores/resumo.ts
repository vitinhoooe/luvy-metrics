// Fica fora do arquivo 'use client': a página (servidor) chama resumirProdutos.

/** O que os produtos da loja dizem de cada fornecedor (ligação pelo nome em produtos.fornecedor). */
export type ResumoFornecedor = { nome: string; produtos: number; valor: number; repor: number }

export const chave = (s: string) => s.trim().toLowerCase()

/** Agrupa produtos ativos pelo nome do fornecedor. */
export function resumirProdutos(produtos: { fornecedor: string | null; quantidade: number; custo: number; estoque_minimo: number }[]) {
  const m = new Map<string, ResumoFornecedor>()
  for (const p of produtos) {
    if (!p.fornecedor?.trim()) continue
    const k = chave(p.fornecedor)
    const r = m.get(k) ?? { nome: p.fornecedor.trim(), produtos: 0, valor: 0, repor: 0 }
    r.produtos++
    r.valor += Math.max(0, Number(p.quantidade)) * Number(p.custo)
    if (Number(p.quantidade) <= Number(p.estoque_minimo)) r.repor++
    m.set(k, r)
  }
  return [...m.values()]
}
