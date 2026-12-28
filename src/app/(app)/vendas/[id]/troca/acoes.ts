'use server'
import { revalidatePath } from 'next/cache'
import { exigirEdicao, mensagemErro } from '@/lib/sessao'
import { FORMAS_PAGAMENTO } from '@/lib/constantes'
import type { ItemCarrinho } from '../../../vender/acoes'

const UUID = /^[0-9a-f-]{36}$/i

export async function registrarTroca(venda: string, devolve: { item: number; quantidade: number }[], leva: ItemCarrinho[], forma: string): Promise<{ erro?: string; id?: string }> {
  try {
    const { supabase } = await exigirEdicao('pdv')
    if (!UUID.test(venda)) return { erro: 'Venda não encontrada.' }
    if (!FORMAS_PAGAMENTO.some((f) => f.id === forma)) return { erro: 'Escolha a forma de pagamento.' }
    const p_devolve = (Array.isArray(devolve) ? devolve : []).filter((d) => Number.isInteger(d.item) && Number.isInteger(d.quantidade) && d.quantidade > 0).map(({ item, quantidade }) => ({ item, quantidade }))
    const p_leva = (Array.isArray(leva) ? leva : []).filter((i) => UUID.test(i.produto_id) && Number.isInteger(i.quantidade) && i.quantidade > 0 && Number(i.preco_unit) >= 0)
      .slice(0, 200).map((i) => ({ produto_id: i.produto_id, quantidade: i.quantidade, preco_unit: Math.round(Number(i.preco_unit) * 100) / 100 }))
    if (!p_devolve.length) return { erro: 'Marque o que a cliente devolveu.' }
    const { data, error } = await supabase.rpc('registrar_troca', { p_venda: venda, p_devolve, p_leva, p_forma: forma })
    if (error) return { erro: mensagemErro(error) }
    ;['/vendas', '/painel', '/caixa', '/produtos', `/vendas/${venda}`].forEach((p) => revalidatePath(p))
    return { id: data as string }
  } catch (e) {
    return { erro: mensagemErro(e) }
  }
}
