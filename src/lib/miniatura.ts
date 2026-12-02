// Miniatura das fotos de produto: mesmo arquivo com "-p" antes do .webp (ex.: produto-abc.webp -> produto-abc-p.webp).
// Usada na grade da vitrine e nas listas, onde a foto aparece pequena. Fotos antigas, sem miniatura, caem na foto inteira (aoFalharMiniatura).

export const caminhoMiniatura = (caminho: string) => caminho.replace(/\.webp$/, '-p.webp')

/** Endereço da miniatura de uma foto de produto da vitrine; outras imagens voltam como estão. */
export function miniatura(url: string): string
export function miniatura(url: string | null | undefined): string | undefined
export function miniatura(url: string | null | undefined) {
  if (!url) return undefined
  return /\/vitrine\/[\w-]+\/produto-[\w-]+\.webp$/.test(url) && !url.endsWith('-p.webp') ? caminhoMiniatura(url) : url
}

/** onError da <img>: se a miniatura não existir, mostra a foto inteira (uma vez só). */
export function aoFalharMiniatura(e: React.SyntheticEvent<HTMLImageElement>, original: string) {
  const img = e.currentTarget
  if (img.dataset.original) return
  img.dataset.original = '1'
  img.src = original
}
