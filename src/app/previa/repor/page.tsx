import { hojeBr, type ItemValidade } from '@/lib/validade'
import { Giro, type ItemGiro } from '../../(app)/repor/Giro'

// giro de exemplo: alguns vendem bem e vão acabar, outros estão parados
const ITENS: ItemGiro[] = [
  { id: '1', nome: 'Sutiã de renda com bojo', categoria: 'Sutiãs', fornecedor: 'Distribuidora Renda Fina', quantidade: 6, custo: 9.5, preco: 24.9, preco_promocional: null, vendidos: 42, por_dia: 1.4, dias_restantes: 4, sugestao: 36, dias_sem_vender: 0, valor_parado: 57 },
  { id: '2', nome: 'Calcinha fio duplo algodão', categoria: 'Calcinhas', fornecedor: 'Distribuidora Renda Fina', quantidade: 0, custo: 15, preco: 39.9, preco_promocional: null, vendidos: 18, por_dia: 0.6, dias_restantes: 0, sugestao: 18, dias_sem_vender: 3, valor_parado: 0 },
  { id: '3', nome: 'Pijama de cetim curto', categoria: 'Pijamas', fornecedor: 'Confecções Bella', quantidade: 5, custo: 38, preco: 89.9, preco_promocional: null, vendidos: 15, por_dia: 0.5, dias_restantes: 10, sugestao: 10, dias_sem_vender: 1, valor_parado: 190 },
  { id: '4', nome: 'Calcinha básica cintura alta', categoria: 'Calcinhas', fornecedor: 'Distribuidora Renda Fina', quantidade: 22, custo: 8, preco: 21.9, preco_promocional: null, vendidos: 20, por_dia: 0.667, dias_restantes: 33, sugestao: 0, dias_sem_vender: 0, valor_parado: 176 },
  { id: '5', nome: 'Camisola de microfibra', categoria: 'Camisolas', fornecedor: 'Moda Íntima Recife', quantidade: 9, custo: 45, preco: 99.9, preco_promocional: null, vendidos: 0, por_dia: 0, dias_restantes: null, sugestao: 0, dias_sem_vender: 94, valor_parado: 405 },
  { id: '6', nome: 'Body de renda vermelho', categoria: 'Lingerie', fornecedor: 'Moda Íntima Recife', quantidade: 7, custo: 52, preco: 119, preco_promocional: 101.09, vendidos: 0, por_dia: 0, dias_restantes: null, sugestao: 0, dias_sem_vender: 71, valor_parado: 364 },
  { id: '7', nome: 'Meia-calça fio 40', categoria: 'Meias', fornecedor: null, quantidade: 14, custo: 6, preco: 19.9, preco_promocional: null, vendidos: 0, por_dia: 0, dias_restantes: null, sugestao: 0, dias_sem_vender: 66, valor_parado: 84 },
]

const em = (dias: number) => new Date(Date.parse(hojeBr()) + dias * 86_400_000).toISOString().slice(0, 10)
const validades = (): ItemValidade[] => [
  { id: 'v1', produto_id: 'a', vence_em: em(-4), quantidade: 2, nome: 'Protetor facial FPS 50', categoria: 'Skincare', custo: 28, preco: 59.9, preco_promocional: null },
  { id: 'v2', produto_id: 'b', vence_em: em(12), quantidade: 3, nome: 'Sérum de vitamina C', categoria: 'Skincare', custo: 32, preco: 79.9, preco_promocional: null },
  { id: 'v3', produto_id: 'c', vence_em: em(41), quantidade: 6, nome: 'Batom matte nude', categoria: 'Batons', custo: 11, preco: 29.9, preco_promocional: 25.39 },
  { id: 'v4', produto_id: 'c', vence_em: em(210), quantidade: 10, nome: 'Batom matte nude', categoria: 'Batons', custo: 11, preco: 29.9, preco_promocional: 25.39 },
]

export default async function PreviaRepor({ searchParams }: { searchParams: Promise<{ v?: string; d?: string }> }) {
  const { v, d } = await searchParams
  return (
    <>
      <div className="lv-top"><div><h1>Estoque inteligente</h1><p>O que repor antes de acabar e o dinheiro parado na prateleira · dados de exemplo</p></div></div>
      <Giro itens={ITENS} validades={validades()} hoje={hojeBr()} vista={v === 'parado' || v === 'validade' ? v : 'repor'} diasParado={[30, 60, 90].includes(Number(d)) ? Number(d) : 60} podeEditar base="/previa/repor" simular />
    </>
  )
}
