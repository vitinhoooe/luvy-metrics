'use server'
import { revalidatePath } from 'next/cache'
import { exigirEdicao, exigirLoja, mensagemErro } from '@/lib/sessao'
import { origem } from '@/lib/origem'
import { TOKEN } from '@/lib/equipe'

export type DadosMembro = { nome: string; comissao: number; desconto_max: number }

export async function salvarMembro(id: string | null, d: DadosMembro): Promise<{ erro?: string }> {
  try {
    const { supabase, loja } = await exigirEdicao('equipe')
    const nome = String(d?.nome ?? '').trim().slice(0, 60)
    const comissao = Math.round(Number(d?.comissao) * 100) / 100, desconto_max = Math.round(Number(d?.desconto_max) * 100) / 100
    if (nome.length < 2) return { erro: 'Informe o nome da vendedora.' }
    if (![comissao, desconto_max].every((n) => Number.isFinite(n) && n >= 0 && n <= 100)) return { erro: 'As porcentagens vão de 0 a 100.' }
    if (id !== null && !TOKEN.test(id)) return { erro: 'Vendedora não encontrada.' }
    const { error } = id
      ? await supabase.from('equipe').update({ nome, comissao, desconto_max }).eq('id', id)
      : await supabase.from('equipe').insert({ loja_id: loja.id, nome, comissao, desconto_max })
    if (error) return { erro: mensagemErro(error) }
    revalidatePath('/equipe'); revalidatePath('/vender')
    return {}
  } catch (e) { return { erro: mensagemErro(e) } }
}

export async function gerarConvite(id: string): Promise<{ erro?: string; link?: string }> {
  try {
    const { supabase } = await exigirEdicao('equipe')
    const { data, error } = await supabase.rpc('equipe_gerar_convite', { p_membro: id })
    if (error) return { erro: mensagemErro(error) }
    revalidatePath('/equipe')
    return { link: `${await origem()}/convite/${data}` }
  } catch (e) { return { erro: mensagemErro(e) } }
}

/** Desligar funciona mesmo com o plano parado: tirar o acesso de alguém não é recurso pago. */
export async function mudarSituacao(id: string, ativo: boolean): Promise<{ erro?: string }> {
  try {
    const { supabase } = ativo ? await exigirEdicao('equipe') : await exigirLoja()
    const { error } = await supabase.rpc('equipe_situacao', { p_membro: id, p_ativo: ativo })
    if (error) return { erro: mensagemErro(error) }
    revalidatePath('/equipe'); revalidatePath('/vender')
    return {}
  } catch (e) { return { erro: mensagemErro(e) } }
}
