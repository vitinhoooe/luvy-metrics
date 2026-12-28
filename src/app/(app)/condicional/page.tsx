import type { Metadata } from 'next'
import { exigirLoja } from '@/lib/sessao'
import { pode } from '@/lib/planos'
import { hojeBr } from '@/lib/fiado'
import type { CondicionalCliente } from '@/lib/condicional'
import { Condicional } from './Condicional'

export const metadata: Metadata = { title: 'Condicional' }

const CAMPOS = 'id, numero, cliente, whatsapp, volta_em, criado_em, fechado_em, venda_id, itens:condicional_itens(id, nome, quantidade, preco_unit, vendeu)'
const linhas = (d: unknown) => ((d ?? []) as CondicionalCliente[]).map((c) => ({ ...c, itens: c.itens.map((i) => ({ ...i, preco_unit: Number(i.preco_unit) })).sort((a, b) => a.id - b.id) }))

export default async function PaginaCondicional() {
  const { supabase, loja, podeEditar, assinatura } = await exigirLoja()
  const [{ data: abertas, error }, { data: fechadas }] = await Promise.all([
    supabase.from('condicionais').select(CAMPOS).eq('status', 'aberta').order('volta_em').limit(500),
    supabase.from('condicionais').select(CAMPOS).eq('status', 'fechada').order('fechado_em', { ascending: false }).limit(50),
  ])
  return (
    <>
      <div className="lv-top"><div><h1>Condicional</h1><p>O que saiu para a cliente provar, quando volta e o que virou venda.</p></div></div>
      {error
        ? <p className="lv-msg erro" role="alert">Não deu para carregar as condicionais agora. Atualize a página.</p>
        : <Condicional abertas={linhas(abertas)} fechadas={linhas(fechadas)} hoje={hojeBr()} loja={loja.nome} podeEditar={podeEditar} lojaFisica={pode(assinatura, 'caixa')} />}
    </>
  )
}
