export const norm = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()

const LIGACAO = new Set(['de', 'da', 'do', 'das', 'dos', 'para', 'pra', 'com', 'e', 'em', 'a', 'o', 'um', 'uma'])

/** Todas as palavras digitadas precisam aparecer em algum dos campos, em qualquer ordem, sem ligar para acento ou plural.
 *  Palavra de 1 ou 2 letras junto de outras ("sutiã preto M") precisa começar uma palavra, senão o tamanho não filtra nada. */
export function achou(busca: string, ...campos: (string | null | undefined)[]): boolean {
  const todas = norm(busca).split(/[\s,;]+/).filter(Boolean)
  const uteis = todas.filter((w) => !LIGACAO.has(w))
  const alvo = norm(campos.filter(Boolean).join(' '))
  return (uteis.length ? uteis : todas).every((w) => (w.length <= 2 && uteis.length > 1 ? alvo.split(/[^a-z0-9]+/).some((x) => x.startsWith(w)) : alvo.includes(w)) || (w.length > 3 && w.endsWith('s') && alvo.includes(w.slice(0, -1))))
}

/** "a, b;  c" → "a, b, c", sem repetir */
export function limparPalavras(v: string): string | null {
  const vistas = new Set<string>()
  const lista = v.split(/[,;\n]+/).map((x) => x.trim().replace(/\s+/g, ' ')).filter((x) => x && !vistas.has(norm(x)) && vistas.add(norm(x)))
  let r = ''
  for (const x of lista) { const n = r ? `${r}, ${x}` : x; if (n.length > 300) break; r = n }
  return r || null
}
