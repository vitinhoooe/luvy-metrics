'use server'
import { revalidatePath } from 'next/cache'
import { exigirEdicao, mensagemErro } from '@/lib/sessao'
import { CANAIS_PDV, FORMAS_PAGAMENTO } from '@/lib/constantes'
import { pode } from '@/lib/planos'
import { dividir, hojeBr, MAX_PARCELAS } from '@/lib/fiado'

export type ItemCarrinho = { produto_id: string; quantidade: number; preco_unit: number }

export type DadosFiado = { cliente: string; whatsapp: string; entrada: number; formaEntrada: string; parcelas: number; primeiro: string }

export async function finalizarVenda(itens: ItemCarrinho[], forma: string, desconto: number, canal = 'balcao', fiado?: DadosFiado, vendedora?: string) {
  try {
    const { supabase, assinatura } = await exigirEdicao('pdv')
    if (canal === 'balcao' && !pode(assinatura, 'caixa')) return { erro: 'Venda de loja física faz parte do Starter e do Pro. Escolha WhatsApp ou Instagram.' }
    const ehFiado = forma === 'fiado' && !!fiado
    if (!ehFiado && !FORMAS_PAGAMENTO.some((f) => f.id === forma)) return { erro: 'Escolha a forma de pagamento.' }
    if (!CANAIS_PDV.some((c) => c.id === canal)) return { erro: 'Escolha onde a venda aconteceu.' }
    const limpos = (Array.isArray(itens) ? itens : [])
      .filter((i) => typeof i.produto_id === 'string' && Number.isInteger(i.quantidade) && i.quantidade > 0 && Number(i.preco_unit) >= 0)
      .slice(0, 200)
      .map((i) => ({ produto_id: i.produto_id, quantidade: i.quantidade, preco_unit: Math.round(Number(i.preco_unit) * 100) / 100 }))
    if (!limpos.length) return { erro: 'Adicione pelo menos um produto.' }

    const p_desconto = Math.round(Math.max(0, Number(desconto) || 0) * 100) / 100
    let chamada
    if (ehFiado) {
      const cliente = String(fiado.cliente ?? '').trim().slice(0, 80)
      const whatsapp = String(fiado.whatsapp ?? '').replace(/\D/g, '').replace(/^55(?=\d{10,11}$)/, '')
      const entrada = Math.round(Math.max(0, Number(fiado.entrada) || 0) * 100) / 100
      const total = Math.round((limpos.reduce((s, i) => s + i.quantidade * i.preco_unit, 0) - p_desconto) * 100) / 100
      const n = Number(fiado.parcelas)
      if (!cliente) return { erro: 'Informe o nome da cliente.' }
      if (whatsapp && !/^\d{10,11}$/.test(whatsapp)) return { erro: 'Confira o WhatsApp da cliente: DDD e número.' }
      if (!Number.isInteger(n) || n < 1 || n > MAX_PARCELAS) return { erro: `Escolha de 1 a ${MAX_PARCELAS} parcelas.` }
      if (!/^\d{4}-\d{2}-\d{2}$/.test(fiado.primeiro) || Number.isNaN(Date.parse(fiado.primeiro)) || fiado.primeiro < hojeBr()) return { erro: 'O primeiro vencimento precisa ser de hoje em diante.' }
      if (entrada > 0 && !FORMAS_PAGAMENTO.some((f) => f.id === fiado.formaEntrada)) return { erro: 'Escolha como a entrada foi paga.' }
      if ((total - entrada) * 100 < n - 0.001) return { erro: 'A entrada precisa ser menor que o total da venda.' }
      chamada = supabase.rpc('registrar_venda_fiado', {
        p_itens: limpos, p_desconto, p_canal: canal, p_cliente: cliente, p_whatsapp: whatsapp || null,
        p_entrada: entrada, p_forma_entrada: entrada > 0 ? fiado.formaEntrada : null, p_parcelas: dividir(total - entrada, n, fiado.primeiro),
      })
    } else {
      chamada = supabase.rpc('registrar_venda', { p_itens: limpos, p_forma: forma, p_desconto, p_canal: canal })
    }
    const { data, error } = await chamada
    if (error) return { erro: mensagemErro(error) }
    // a venda já está feita: se a comissão falhar, dá para dizer quem vendeu na tela da venda
    if (vendedora) await supabase.rpc('atribuir_vendedora', { p_venda: data, p_membro: vendedora })
    const { data: venda } = await supabase.from('vendas').select('numero, total').eq('id', data).single()
    revalidatePath('/painel')
    revalidatePath('/caixa')
    revalidatePath('/vendas')
    if (ehFiado) revalidatePath('/fiado')
    return { ok: true as const, id: data as string, numero: venda?.numero as number, total: Number(venda?.total ?? 0) }
  } catch (e) {
    return { erro: mensagemErro(e) }
  }
}
