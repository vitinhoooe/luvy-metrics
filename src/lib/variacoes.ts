// Tamanho e cor: cada combinação é um produto próprio (estoque, código de barras, etiqueta e venda separados),
// ligado aos irmãos por `grupo`. O nome guarda tudo ("Sutiã de renda · Preto · M"), então venda, pedido, recibo
// e fiado funcionam sem saber de variação. Só o cadastro e a vitrine juntam os irmãos num produto só.
import { norm } from './busca'

export const MAX_VARIACOES = 60
export const TAMANHOS_PRONTOS = ['PP', 'P', 'M', 'G', 'GG', 'XG', 'Único']

const limpo = (v: unknown, max: number) => String(v ?? '').trim().replace(/\s+/g, ' ').slice(0, max) || null
export const limparCor = (v: unknown) => limpo(v, 40)
export const limparTamanho = (v: unknown) => limpo(v, 20)

/** "Preto, Vermelho" → ["Preto", "Vermelho"], sem repetir */
export function lerLista(v: unknown, max: number): string[] {
  const vistas = new Set<string>()
  return String(v ?? '').split(/[,;\n]+/).map((x) => limpo(x, max)).filter((x): x is string => !!x && !vistas.has(norm(x)) && !!vistas.add(norm(x)))
}

/** O nome base encurta se precisar: a cor e o tamanho nunca são cortados. */
export function nomeVariacao(base: string, cor: string | null, tamanho: string | null) {
  const fim = [cor, tamanho].filter(Boolean).map((x) => ` · ${x}`).join('')
  return base.slice(0, 160 - fim.length).trim() + fim
}

export type Combinacao = { cor: string | null; tamanho: string | null }
export function combinar(cores: string[], tamanhos: string[]): Combinacao[] {
  if (!cores.length && !tamanhos.length) return []
  return (cores.length ? cores : [null]).flatMap((cor) => (tamanhos.length ? tamanhos : [null]).map((tamanho) => ({ cor, tamanho })))
}
export const chaveComb = (c: Combinacao) => `${norm(c.cor ?? '')}|${norm(c.tamanho ?? '')}`

const ORDEM = ['rn', 'pp', 'p', 'm', 'g', 'gg', 'xg', 'eg', 'xgg', 'g1', 'g2', 'g3', 'g4', 'g5', 'unico', 'u']
/** P, M, G na ordem certa; números em ordem crescente; o resto em ordem alfabética. */
export function ordenarTamanhos(a: string, b: string) {
  const i = ORDEM.indexOf(norm(a)), j = ORDEM.indexOf(norm(b))
  if (i >= 0 && j >= 0) return i - j
  if (i >= 0 || j >= 0) return i >= 0 ? -1 : 1
  return a.localeCompare(b, 'pt-BR', { numeric: true })
}

type Item = { id: string; nome: string; preco: number; disponivel: number; foto: string | null; destaque?: boolean; grupo?: string | null; base?: string | null; cor?: string | null; tamanho?: string | null }
export type Cartao<T extends Item> = { chave: string; nome: string; vars: T[]; capa: T; preco: number; varia: boolean; disponivel: number; destaque: boolean }

/** Junta os irmãos num cartão só, mantendo a ordem em que apareceram. */
export function agrupar<T extends Item>(produtos: T[]): Cartao<T>[] {
  const m = new Map<string, T[]>()
  for (const p of produtos) { const k = p.grupo || p.id; const l = m.get(k); if (l) l.push(p); else m.set(k, [p]) }
  return [...m].map(([chave, vars]) => {
    // preço e capa saem do que dá para comprar; se tudo acabou, do que existe
    const vivos = vars.some((v) => v.disponivel > 0) ? vars.filter((v) => v.disponivel > 0) : vars
    const capa = vivos.find((v) => v.foto) ?? vars.find((v) => v.foto) ?? vivos[0]
    const menor = vivos.reduce((a, b) => (b.preco < a.preco ? b : a))
    return {
      chave, vars, capa, nome: (vars[0].grupo && vars[0].base) || vars[0].nome, preco: menor.preco,
      varia: vivos.some((v) => v.preco !== menor.preco), disponivel: vars.reduce((s, v) => s + v.disponivel, 0), destaque: vars.some((v) => v.destaque),
    }
  })
}

/** Quantos produtos a loja tem, contando tamanhos e cores do mesmo produto como um só. */
export const contarProdutos = (linhas: { id: string; grupo: string | null }[]) => new Set(linhas.map((l) => l.grupo ?? l.id)).size
