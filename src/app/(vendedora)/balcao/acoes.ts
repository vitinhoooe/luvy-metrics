'use server'
import { revalidatePath } from 'next/cache'
import { exigirVendedora, mensagemErro } from '@/lib/sessao'
import type { ItemCarrinho } from '../../(app)/vender/acoes'

/** Preço, limite de desconto e estoque são conferidos no banco: o que vem da tela não é confiável. */
export async function venderBalcao(itens: ItemCarrinho[], forma: string, desconto: number, canal: string) {
  try {
    const { supabase } = await exigirVendedora()
    const p_itens = (Array.isArray(itens) ? itens : []).slice(0, 200).map((i) => ({ produto_id: String(i.produto_id), quantidade: Math.trunc(Number(i.quantidade)) }))
    const { data, error } = await supabase.rpc('equipe_vender', { p_itens, p_forma: String(forma), p_desconto: Number(desconto) || 0, p_canal: String(canal) })
    if (error) return { erro: mensagemErro(error) }
    revalidatePath('/balcao'); revalidatePath('/minhas-vendas')
    const v = data as { id: string; numero: number; total: number }
    return { ok: true as const, id: v.id, numero: v.numero, total: Number(v.total) }
  } catch (e) { return { erro: mensagemErro(e) } }
}
