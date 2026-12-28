import 'server-only'
import { cache } from 'react'
import { redirect } from 'next/navigation'
import { headers } from 'next/headers'
import { createClient } from '@/lib/supabase/server'
import type { Ramo } from '@/lib/ramos'
import { emDia, pode, type Assinatura, type Recurso } from '@/lib/planos'

export type Loja = {
  id: string
  nome: string
  slug: string
  cidade: string
  uf: string
  categorias: string[]
  ramo: Ramo
  whatsapp: string | null
}

/** Usuária + loja + assinatura da requisição atual (memorizado por requisição). */
export const contexto = cache(async () => {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) return { supabase, user: null, loja: null, assinatura: null } as const

  const { data: loja } = await supabase
    .from('lojas')
    .select('id, nome, slug, cidade, uf, categorias, whatsapp, ramo')
    .eq('dono', user.id)
    .maybeSingle<Loja>()

  let assinatura: Assinatura | null = null
  if (loja) {
    const { data } = await supabase
      .from('assinaturas')
      .select('plano, status, teste_ate, pago_ate')
      .eq('loja_id', loja.id)
      .maybeSingle<Assinatura>()
    assinatura = data
  }
  return { supabase, user, loja, assinatura } as const
})

const LIVRES = ['/planos', '/conta', '/ajuda']

/** Para páginas do app: exige login e loja criada. */
export async function exigirLoja() {
  const c = await contexto()
  if (!c.user) redirect('/entrar')
  if (!c.loja || !c.assinatura) redirect('/comecar')
  // teste ou plano acabou: só Planos, Minha conta e Ajuda ficam abertos (os dados continuam guardados)
  if (!emDia(c.assinatura)) {
    const caminho = (await headers()).get('x-caminho') ?? ''
    if (!LIVRES.some((p) => caminho === p || caminho.startsWith(p + '/'))) redirect('/planos')
  }
  return { ...c, user: c.user, loja: c.loja, assinatura: c.assinatura, podeEditar: emDia(c.assinatura) }
}

/** Para Server Actions que alteram dados: exige plano em dia (e o recurso, se informado). */
export async function exigirEdicao(recurso?: Recurso) {
  const c = await contexto()
  if (!c.user || !c.loja || !c.assinatura) throw new Error('Faça login novamente.')
  if (!emDia(c.assinatura)) throw new Error('Seu teste ou plano acabou. Escolha um plano para continuar editando.')
  if (recurso && !pode(c.assinatura, recurso)) throw new Error('Este recurso não está no seu plano.')
  return { ...c, user: c.user, loja: c.loja, assinatura: c.assinatura }
}

/** Traduz os erros das funções do banco para mensagens humanas. */
export function mensagemErro(e: unknown): string {
  const m = e instanceof Error ? e.message : typeof e === 'object' && e && 'message' in e ? String((e as { message: unknown }).message) : String(e)
  if (m.includes('ESTOQUE_INSUFICIENTE')) return `Estoque insuficiente: ${m.split('ESTOQUE_INSUFICIENTE:')[1] ?? ''}`.trim()
  if (m.includes('SEM_ACESSO') || m.includes('row-level security')) return 'Seu teste ou plano acabou. Escolha um plano para continuar editando.'
  if (m.includes('PRODUTO_NAO_ENCONTRADO')) return 'Produto não encontrado.'
  if (m.includes('FIADO_SEM_CLIENTE')) return 'Informe o nome da cliente.'
  if (m.includes('PARCELAS_')) return 'As parcelas não fecham com o total da venda. Confira a entrada e o número de parcelas.'
  if (m.includes('PARCELA_NAO_ENCONTRADA')) return 'Esta parcela já foi recebida ou a venda foi cancelada. Atualize a tela.'
  if (m.includes('VALOR_INVALIDO')) return 'Informe um valor maior que zero e até o valor da parcela.'
  if (m.includes('RECEBIMENTO_FECHADO')) return 'Não dá para desfazer: este dinheiro entrou em um caixa que já foi fechado.'
  if (m.includes('CONDICIONAL_NAO_ENCONTRADA')) return 'Esta condicional já foi fechada. Atualize a tela.'
  if (m.includes('TROCA_FIADO')) return 'Esta venda foi fiado: a peça nova precisa valer o mesmo ou mais. Para só devolver, cancele a venda.'
  if (m.includes('TROCA_')) return 'Confira o que a cliente devolveu: a quantidade não bate com a venda.'
  if (m.includes('VENDA_COM_TROCA')) return 'Esta venda já teve troca. Cancele primeiro a venda da troca.'
  if (m.includes('VENDA_NAO_ENCONTRADA')) return 'Venda não encontrada ou já cancelada.'
  if (m.includes('VENDA_VAZIA')) return 'Adicione pelo menos um produto.'
  if (m.includes('LIMITE_5000_LINHAS')) return 'A planilha passa de 5.000 linhas. Divida em partes.'
  if (m.includes('produtos_variacao_uq')) return 'Este produto já tem essa cor e esse tamanho.'
  if (m.includes('produtos_codigo_uq')) return 'Já existe um produto com esse código de barras.'
  if (m.includes('lojas_slug_key')) return 'Esse endereço de loja já está em uso. Escolha outro.'
  return m || 'Algo deu errado. Tente de novo.'
}
