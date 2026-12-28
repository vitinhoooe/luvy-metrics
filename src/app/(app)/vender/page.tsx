import type { Metadata } from 'next'
import { exigirLoja } from '@/lib/sessao'
import { pode } from '@/lib/planos'
import { FIADO_LIGADO } from '@/lib/constantes'
import { Pdv, type ProdPdv } from './Pdv'

export const metadata: Metadata = { title: 'Vender' }

export default async function Vender() {
  const { supabase, podeEditar, assinatura } = await exigirLoja()
  const lojaFisica = pode(assinatura, 'caixa')
  const [{ data: produtos }, { data: caixa }, { data: equipe }] = await Promise.all([
    supabase.from('produtos').select('id, nome, preco, quantidade, codigo_barras, categoria, palavras').eq('ativo', true).order('nome').limit(5000),
    supabase.from('caixas').select('id').eq('status', 'aberto').maybeSingle(),
    pode(assinatura, 'equipe') ? supabase.from('equipe').select('id, nome').eq('ativo', true).order('nome').limit(200) : Promise.resolve({ data: [] }),
  ])
  const lista = ((produtos ?? []) as ProdPdv[]).map((p) => ({ ...p, preco: Number(p.preco) }))
  return (
    <>
      <div className="lv-top">
        <div>
          <h1>{lojaFisica ? 'Vender na loja' : 'Registrar venda'}</h1>
          <p>{lojaFisica ? 'Cada venda baixa o estoque na hora.' : 'Vendeu no WhatsApp ou no Instagram? Registre aqui e o estoque baixa na hora.'}</p>
        </div>
      </div>
      <Pdv produtos={lista} caixaAberto={!!caixa} podeEditar={podeEditar} fiado={FIADO_LIGADO} lojaFisica={lojaFisica} equipe={equipe ?? []} />
    </>
  )
}
