// dados fictícios só para a prévia visual
export const PRODUTOS_EXEMPLO = [
  { id: '1', nome: 'Sutiã de renda com bojo', categoria: 'Sutiãs', codigo_barras: '7890000000017', custo: 9.5, preco: 24.9, quantidade: 14, estoque_minimo: 3 },
  { id: '2', nome: 'Calcinha fio duplo algodão', categoria: 'Calcinhas', codigo_barras: null, custo: 15, preco: 39.9, quantidade: 2, estoque_minimo: 3 },
  { id: '3', nome: 'Pijama de cetim curto', categoria: 'Pijamas', codigo_barras: '7890000000024', custo: 38, preco: 89.9, quantidade: 6, estoque_minimo: 2 },
  { id: '4', nome: 'Body de renda preto', categoria: 'Lingerie', codigo_barras: null, custo: 52, preco: 119, quantidade: 0, estoque_minimo: 1 },
  { id: '5', nome: 'Calcinha básica cintura alta', categoria: 'Calcinhas', codigo_barras: '7890000000031', custo: 8, preco: 21.9, quantidade: 22, estoque_minimo: 5 },
  { id: '6', nome: 'Camisola de microfibra', categoria: 'Camisolas', codigo_barras: null, custo: 45, preco: 39.9, quantidade: 3, estoque_minimo: 1 },
  { id: '7', nome: 'Kit 3 calcinhas básicas', categoria: 'Calcinhas', codigo_barras: '7890000000048', custo: 4.2, preco: 12.9, quantidade: 40, estoque_minimo: 10 },
  { id: '8', nome: 'Meia-calça fio 40', categoria: 'Meias', codigo_barras: null, custo: 6, preco: 19.9, quantidade: 9, estoque_minimo: 2 },
]

// exemplos dos outros ramos: ?ramo=semijoias ou ?ramo=maquiagem nas prévias
type Exemplo = (typeof PRODUTOS_EXEMPLO)[number]
const linha = (id: string, nome: string, categoria: string, custo: number, preco: number, quantidade: number, estoque_minimo = 2): Exemplo =>
  ({ id, nome, categoria, codigo_barras: `78900000001${id}`, custo, preco, quantidade, estoque_minimo })
const SEMIJOIAS = [
  linha('11', 'Brinco argola média', 'Brincos', 14, 39.9, 12),
  linha('12', 'Colar ponto de luz', 'Colares', 22, 59.9, 7),
  linha('13', 'Pulseira de elos', 'Pulseiras', 19, 54.9, 2, 3),
  linha('14', 'Anel solitário', 'Anéis', 16, 44.9, 5),
  linha('15', 'Brinco de pérola', 'Brincos', 11, 34.9, 18),
  linha('16', 'Tornozeleira delicada', 'Tornozeleiras', 12, 32.9, 9),
  linha('17', 'Colar com pingente de coração', 'Colares', 24, 64.9, 1),
  linha('18', 'Conjunto colar e brincos', 'Conjuntos', 35, 99.9, 4),
]
const MAQUIAGEM = [
  linha('21', 'Batom matte rosa queimado', 'Boca', 11, 29.9, 14),
  linha('22', 'Base líquida média 02', 'Rosto', 21, 49.9, 6),
  linha('23', 'Paleta de sombras 9 cores', 'Olhos', 28, 69.9, 3, 3),
  linha('24', 'Máscara de cílios preta', 'Olhos', 15, 39.9, 11),
  linha('25', 'Blush compacto pêssego', 'Rosto', 13, 32.9, 2, 3),
  linha('26', 'Kit 3 pincéis', 'Pincéis e acessórios', 19, 47.9, 8),
  linha('27', 'Hidratante facial 50 g', 'Pele', 18, 44.9, 9),
  linha('28', 'Esmalte vermelho', 'Unhas', 4, 11.9, 25, 5),
]
export function produtosExemplo(ramo?: string): Exemplo[] {
  return ramo === 'semijoias' ? SEMIJOIAS : ramo === 'maquiagem' ? MAQUIAGEM : PRODUTOS_EXEMPLO
}
export const lojaExemplo = (ramo?: string) => (ramo === 'semijoias' ? 'Brilho & Cia' : ramo === 'maquiagem' ? 'Cor & Cia' : 'Amor & Cia')
