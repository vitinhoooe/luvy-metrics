// Tamanhos de etiqueta à venda no Brasil. Medidas em milímetros.
export type Formato = {
  id: string; nome: string; dica: string
  larg: number; alt: number; colunas: number; linhas: number
  pagLarg: number; pagAlt: number; margemX: number; margemY: number; vaoX: number
}
export const FORMATOS: Formato[] = [
  { id: '50x30', nome: 'Rolo 50 × 30 mm', dica: 'impressora de etiqueta, uma por vez', larg: 50, alt: 30, colunas: 1, linhas: 1, pagLarg: 50, pagAlt: 30, margemX: 0, margemY: 0, vaoX: 0 },
  { id: '40x25', nome: 'Rolo 40 × 25 mm', dica: 'impressora de etiqueta, uma por vez', larg: 40, alt: 25, colunas: 1, linhas: 1, pagLarg: 40, pagAlt: 25, margemX: 0, margemY: 0, vaoX: 0 },
  { id: '33x22', nome: 'Rolo 33 × 22 mm, 3 colunas', dica: 'impressora de etiqueta, três por linha', larg: 33, alt: 22, colunas: 3, linhas: 1, pagLarg: 105, pagAlt: 22, margemX: 1, margemY: 0, vaoX: 2 },
  { id: 'a4-33', nome: 'Folha A4 com 33 etiquetas', dica: 'impressora comum, papel adesivo de 63,5 × 25,4 mm', larg: 63.5, alt: 25.4, colunas: 3, linhas: 11, pagLarg: 210, pagAlt: 297, margemX: 7.21, margemY: 8.8, vaoX: 2.54 },
]

/** Largura de cada barra, em mm. Prefere múltiplos de 0,125 mm (o ponto das impressoras de etiqueta) para a barra sair nítida. */
export function larguraModulo(f: Formato, modulos: number) {
  const max = Math.min((f.larg - 3) / (modulos + 20), 0.375) // 20 módulos = margem branca que o leitor exige
  const exato = Math.floor(max / 0.125 + 1e-9) * 0.125
  return exato >= 0.25 ? exato : max
}
export const LEITURA_MINIMA = 0.19 // abaixo disso leitor barato costuma falhar

/** Separa as etiquetas em páginas. "pular" = etiquetas já usadas no começo da folha. */
export function paginar<T>(etiquetas: T[], f: Formato, pular = 0): (T | null)[][] {
  const porPagina = f.colunas * f.linhas
  const todas: (T | null)[] = [...Array(Math.min(Math.max(pular, 0), porPagina - 1)).fill(null), ...etiquetas]
  return Array.from({ length: Math.ceil(todas.length / porPagina) }, (_, i) => todas.slice(i * porPagina, (i + 1) * porPagina))
}
