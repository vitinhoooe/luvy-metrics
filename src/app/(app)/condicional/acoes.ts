'use server'
import { revalidatePath } from 'next/cache'
import { exigirEdicao, mensagemErro } from '@/lib/sessao'
import { CANAIS_PDV, FORMAS_PAGAMENTO } from '@/lib/constantes'
import { pode } from '@/lib/planos'
import { dividir, hojeBr, MAX_PARCELAS } from '@/lib/fiado'
import type { ItemCarrinho } from '../vender/acoes'

const UUID = /^[0-9a-f-]{36}$/i
const atualizar = () => ['/condicional', '/caixa', '/vendas', '/painel', '/fiado', '/produtos'].forEach((p) => revalidatePath(p))
const dataOk = (d: string) => /^\d{4}-\d{2}-\d{2}$/.test(d) && !Number.isNaN(Date.parse(d)) && d >= hojeBr()

export async function criarCondicional(itens: ItemCarrinho[], d: { cliente: string; whatsapp: string; volta: string }): Promise<{ erro?: string; numero?: number }> {
  try {
    const { supabase } = await exigirEdicao('pdv')
    const limpos = (Array.isArray(itens) ? itens : [])
      .filter((i) => UUID.test(i.produto_id) && Number.isInteger(i.quantidade) && i.quantidade > 0 && Number(i.preco_unit) >= 0)
      .slice(0, 200)
      .map((i) => ({ produto_id: i.produto_id, quantidade: i.quantidade, preco_unit: Math.round(Number(i.preco_unit) * 100) / 100 }))
    if (!limpos.length) return { erro: 'Adicione pelo menos um produto.' }
    const cliente = String(d.cliente ?? '').trim().slice(0, 80)
    const whatsapp = String(d.whatsapp ?? '').replace(/\D/g, '').replace(/^55(?=\d{10,11}$)/, '')
    if (!cliente) return { erro: 'Informe o nome da cliente.' }
    if (whatsapp && !/^\d{10,11}$/.test(whatsapp)) return { erro: 'Confira o WhatsApp da cliente: DDD e número.' }
    if (!dataOk(String(d.volta))) return { erro: 'A data de volta precisa ser de hoje em diante.' }
    const { data, error } = await supabase.rpc('criar_condicional', { p_itens: limpos, p_cliente: cliente, p_whatsapp: whatsapp || null, p_volta: d.volta })
    if (error) return { erro: mensagemErro(error) }
    atualizar()
    return { numero: Number(data) }
  } catch (e) {
    return { erro: mensagemErro(e) }
  }
}

export type Fechamento = { vendidos: { item: number; quantidade: number }[]; forma: string; desconto: number; canal: string; parcelas: number; primeiro: string }

export async function fecharCondicional(id: string, f: Fechamento): Promise<{ erro?: string; venda?: string | null }> {
  try {
    const { supabase, assinatura } = await exigirEdicao('pdv')
    if (!UUID.test(id)) return { erro: 'Condicional não encontrada.' }
    const vendidos = (Array.isArray(f.vendidos) ? f.vendidos : []).filter((v) => Number.isInteger(v.item) && Number.isInteger(v.quantidade) && v.quantidade > 0)
    if (!CANAIS_PDV.some((c) => c.id === f.canal)) return { erro: 'Escolha onde a venda aconteceu.' }
    if (vendidos.length && f.canal === 'balcao' && !pode(assinatura, 'caixa')) return { erro: 'Venda de loja física faz parte do Starter e do Pro. Escolha WhatsApp ou Instagram.' }
    const fiado = f.forma === 'fiado'
    if (!fiado && !FORMAS_PAGAMENTO.some((x) => x.id === f.forma)) return { erro: 'Escolha a forma de pagamento.' }
    let p_desconto = Math.round(Math.max(0, Number(f.desconto) || 0) * 100) / 100
    let p_parcelas = null
    if (vendidos.length && fiado) {
      if (!Number.isInteger(f.parcelas) || f.parcelas < 1 || f.parcelas > MAX_PARCELAS) return { erro: `Escolha de 1 a ${MAX_PARCELAS} parcelas.` }
      if (!dataOk(String(f.primeiro))) return { erro: 'O primeiro vencimento precisa ser de hoje em diante.' }
      const { data: itens } = await supabase.from('condicional_itens').select('id, preco_unit').eq('condicional_id', id)
      const preco = new Map((itens ?? []).map((i) => [Number(i.id), Number(i.preco_unit)]))
      const sub = vendidos.reduce((s, v) => s + v.quantidade * (preco.get(v.item) ?? 0), 0)
      p_desconto = Math.min(p_desconto, sub)
      const total = Math.round((sub - p_desconto) * 100) / 100
      if (total * 100 < f.parcelas) return { erro: 'O total precisa ser maior que zero para vender fiado.' }
      p_parcelas = dividir(total, f.parcelas, f.primeiro)
    }
    const { data, error } = await supabase.rpc('fechar_condicional', { p_id: id, p_vendidos: vendidos, p_forma: f.forma, p_desconto, p_canal: f.canal, p_parcelas })
    if (error) return { erro: mensagemErro(error) }
    atualizar()
    return { venda: (data as string | null) ?? null }
  } catch (e) {
    return { erro: mensagemErro(e) }
  }
}
