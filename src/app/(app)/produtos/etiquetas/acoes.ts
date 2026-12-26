'use server'
import { revalidatePath } from 'next/cache'
import { codigoInterno } from '@/lib/codigo128'
import { exigirEdicao, mensagemErro } from '@/lib/sessao'

/** Cria o código de barras dos produtos que ainda não têm. Nunca troca um código que já existe. */
export async function criarCodigos(ids: string[]): Promise<{ codigos: Record<string, string>; erro?: string }> {
  const codigos: Record<string, string> = {}
  try {
    const { supabase, loja } = await exigirEdicao('catalogo')
    const alvo = (Array.isArray(ids) ? ids : []).filter((i) => typeof i === 'string' && /^[0-9a-f-]{36}$/i.test(i)).slice(0, 200)
    const criar = async (id: string) => {
      for (let tentativa = 0; tentativa < 5; tentativa++) {
        const codigo = codigoInterno()
        const { data, error } = await supabase.from('produtos').update({ codigo_barras: codigo, atualizado_em: new Date().toISOString() })
          .eq('id', id).eq('loja_id', loja.id).eq('ativo', true).is('codigo_barras', null).select('id')
        if (!error) { if (data.length) codigos[id] = codigo; return }
        if (!error.message.includes('produtos_codigo_uq')) throw error // sorteou um código que já existe: tenta outro
      }
    }
    for (let i = 0; i < alvo.length; i += 10) await Promise.all(alvo.slice(i, i + 10).map(criar))
    revalidatePath('/produtos')
    revalidatePath('/vender')
    return { codigos }
  } catch (e) {
    return { codigos, erro: mensagemErro(e) }
  }
}
