'use server'
import { revalidatePath } from 'next/cache'
import { exigirEdicao, mensagemErro } from '@/lib/sessao'
import { FORMAS_PAGAMENTO } from '@/lib/constantes'

type R = { erro?: string }
const UUID = /^[0-9a-f-]{36}$/i
const atualizar = () => ['/fiado', '/caixa', '/vendas'].forEach((p) => revalidatePath(p))

export async function receberParcela(id: string, valor: number, forma: string): Promise<R> {
  try {
    const { supabase } = await exigirEdicao('pdv')
    if (!UUID.test(id)) return { erro: 'Parcela não encontrada.' }
    if (!FORMAS_PAGAMENTO.some((f) => f.id === forma)) return { erro: 'Escolha como a cliente pagou.' }
    const { error } = await supabase.rpc('receber_parcela', { p_parcela: id, p_valor: Number(valor) || 0, p_forma: forma })
    if (error) return { erro: mensagemErro(error) }
    atualizar()
    return {}
  } catch (e) {
    return { erro: mensagemErro(e) }
  }
}

export async function desfazerRecebimento(id: string): Promise<R> {
  try {
    const { supabase } = await exigirEdicao('pdv')
    if (!UUID.test(id)) return { erro: 'Parcela não encontrada.' }
    const { error } = await supabase.rpc('desfazer_recebimento', { p_parcela: id })
    if (error) return { erro: mensagemErro(error) }
    atualizar()
    return {}
  } catch (e) {
    return { erro: mensagemErro(e) }
  }
}
