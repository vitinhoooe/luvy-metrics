import Link from 'next/link'
import type { Metadata } from 'next'
import { exigirLoja } from '@/lib/sessao'
import { pode, emDia } from '@/lib/planos'
import { lerMes, mesAtual, type Membro, type Resumo } from '@/lib/equipe'
import { Equipe } from './Equipe'

export const metadata: Metadata = { title: 'Equipe' }

export default async function PaginaEquipe({ searchParams }: { searchParams: Promise<{ m?: string }> }) {
  const { supabase, loja, assinatura, podeEditar } = await exigirLoja()
  const mes = lerMes((await searchParams).m)
  const topo = <div className="lv-top"><div><h1>Equipe</h1><p>Quem vende com você, com acesso só para vender e a comissão do mês.</p></div></div>
  const [{ data: membros, error }, { data: linhas, error: e2 }] = await Promise.all([
    supabase.from('equipe').select('id, nome, comissao, desconto_max, ativo, usuario, convite_ate').order('ativo', { ascending: false }).order('nome').limit(200),
    supabase.rpc('comissoes_do_mes', { p_mes: `${mes}-01` }),
  ])
  if (error || e2) return <>{topo}<p className="lv-msg erro" role="alert">Não deu para carregar a equipe agora. Atualize a página.</p></>
  const libera = pode(assinatura, 'equipe')
  if (!libera && emDia(assinatura) && !membros?.length) {
    return <>{topo}<div className="lv-card lv-vazio"><h3>Equipe faz parte do Starter e do Pro</h3><p>Cada vendedora entra com a senha dela, só para vender, e a comissão sai calculada.</p><div className="lv-acoes"><Link href="/planos" className="lv-btn">Ver planos</Link></div></div></>
  }
  const lista: Membro[] = (membros ?? []).map((m) => ({ id: m.id, nome: m.nome, comissao: Number(m.comissao), desconto_max: Number(m.desconto_max), ativo: m.ativo, conectada: !!m.usuario, convite_ate: m.convite_ate }))
  const resumos = Object.fromEntries(((linhas ?? []) as { vendedor_id: string; vendas: number; total: number; comissao: number }[])
    .map((r): [string, Resumo] => [r.vendedor_id, { vendas: Number(r.vendas), total: Number(r.total), comissao: Number(r.comissao) }]))
  return <>{topo}{!libera && <p className="lv-msg alerta" style={{ marginBottom: 12 }}>O acesso das vendedoras está parado: ele faz parte do Starter e do Pro.</p>}<Equipe membros={lista} resumos={resumos} mes={mes} atual={mesAtual()} loja={loja.nome} podeEditar={podeEditar && libera} /></>
}
