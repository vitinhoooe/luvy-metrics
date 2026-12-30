import Link from 'next/link'
import { notFound } from 'next/navigation'
import type { Metadata } from 'next'
import { exigirLoja } from '@/lib/sessao'
import { lerRamo } from '@/lib/ramos'
import { dataHora, num } from '@/lib/formato'
import { ordenarTamanhos } from '@/lib/variacoes'
import { FormMovimento, FormProduto, FormVariacao, type ProdutoForm } from '../FormProduto'
import { FotosProduto } from '../FotosProduto'
import { Validade } from '../Validade'
import { hojeBr, type Lote } from '@/lib/validade'
import { arquivarProduto } from '../acoes'

export const metadata: Metadata = { title: 'Produto' }

const TIPO: Record<string, string> = {
  entrada: 'Entrada', saida: 'Saída', ajuste: 'Contagem', venda: 'Venda', cancelamento: 'Venda cancelada', importacao: 'Planilha',
}

export default async function Produto({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ novo?: string }> }) {
  const { supabase, loja, podeEditar } = await exigirLoja()
  const { id } = await params
  const { novo } = await searchParams
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound()

  const [{ data: p }, { data: movs }, { data: lotes }] = await Promise.all([
    supabase.from('produtos').select('*').eq('id', id).eq('ativo', true).maybeSingle(),
    supabase.from('movimentos').select('id, tipo, quantidade, motivo, criado_em').eq('produto_id', id).order('criado_em', { ascending: false }).limit(30),
    supabase.from('validades').select('id, vence_em, quantidade').eq('produto_id', id).order('vence_em').limit(200),
  ])
  if (!p) notFound()
  const { data: opcoes } = p.grupo
    ? await supabase.from('produtos').select('id, cor, tamanho, quantidade, estoque_minimo').eq('grupo', p.grupo).eq('ativo', true).limit(100)
    : { data: null }
  const irmaos = (opcoes ?? []).sort((a, b) => (a.cor ?? '').localeCompare(b.cor ?? '', 'pt-BR') || ordenarTamanhos(a.tamanho ?? '', b.tamanho ?? ''))
  const produto = { ...p, custo: Number(p.custo), preco: Number(p.preco) } as ProdutoForm & { quantidade: number; estoque_minimo: number }

  return (
    <>
      <div className="lv-top">
        <div>
          <h1>{produto.nome}</h1>
          <p><Link href="/produtos">← Produtos</Link></p>
        </div>
        <div className="lv-kpi" style={{ padding: '10px 16px' }}>
          <span>Em estoque</span>
          <strong style={{ fontSize: 24, marginTop: 2, color: produto.quantidade <= produto.estoque_minimo ? 'var(--warn)' : undefined }}>{num(produto.quantidade)}</strong>
        </div>
      </div>
      {novo && <p className="lv-msg ok" style={{ marginBottom: 14 }}>Produto cadastrado.</p>}

      <div className="lv-grid c2" style={{ alignItems: 'start' }}>
        <div className="lv-card">
          <h2>Dados do produto</h2>
          <FormProduto key={produto.id} ramo={lerRamo(loja.ramo)} p={produto} podeEditar={podeEditar} />
        </div>
        <div className="lv-grid">
          <div className="lv-card">
            <h2>Tamanhos e cores</h2>
            {irmaos.length > 0 ? (
              <div className="lv-chips" style={{ marginBottom: 14 }}>
                {irmaos.map((i) => (
                  <Link key={i.id} href={`/produtos/${i.id}`} className={`lv-chip${i.id === p.id ? ' on' : ''}`}>
                    {[i.cor, i.tamanho].filter(Boolean).join(' · ')}<em>{i.quantidade}</em>
                  </Link>
                ))}
              </div>
            ) : <p style={{ color: 'var(--dim)', fontSize: 14, marginBottom: 12 }}>Tem outra cor ou tamanho? Adicione aqui. A cliente vê um produto só e escolhe.</p>}
            <FormVariacao key={irmaos.length} id={produto.id!} temGrupo={!!p.grupo} podeEditar={podeEditar} />
          </div>
          <div className="lv-card">
            <h2>Fotos na vitrine{p.grupo && <small>{[p.cor, p.tamanho].filter(Boolean).join(' · ')}</small>}</h2>
            {p.grupo && <p style={{ color: 'var(--dim)', fontSize: 13, marginBottom: 10 }}>Basta pôr a foto em um tamanho de cada cor: os outros usam a mesma.</p>}
            <FotosProduto produtoId={produto.id!} fotos={(p.fotos ?? []) as string[]} podeEditar={podeEditar} />
          </div>
          <div className="lv-card">
            <h2>Movimentar estoque</h2>
            <FormMovimento id={produto.id!} atual={produto.quantidade} podeEditar={podeEditar} />
          </div>
          <div className="lv-card" id="validade">
            <h2>Validade</h2>
            <Validade id={produto.id!} estoque={produto.quantidade} lotes={(lotes ?? []) as Lote[]} hoje={hojeBr()} podeEditar={podeEditar} />
          </div>
          <div className="lv-card">
            <h2>Histórico <small>últimos 30</small></h2>
            {!movs?.length ? <p style={{ color: 'var(--dim)', fontSize: 14 }}>Sem movimentações.</p> : (
              <div className="lv-lista">
                {movs.map((m) => (
                  <div key={m.id}>
                    <span className="lv-selo">{TIPO[m.tipo] ?? m.tipo}</span>
                    <span style={{ color: 'var(--dim)', fontSize: 13 }}>{dataHora(m.criado_em)}{m.motivo ? ` · ${m.motivo}` : ''}</span>
                    <span className="fim" style={{ fontWeight: 600, color: m.quantidade < 0 ? 'var(--err)' : 'var(--ok)' }}>{m.quantidade > 0 ? '+' : ''}{m.quantidade}</span>
                  </div>
                ))}
              </div>
            )}
          </div>
          {podeEditar && (
            <form action={arquivarProduto}>
              <input type="hidden" name="id" value={produto.id} />
              <button className="lv-btn perigo pq" type="submit">{p.grupo ? 'Remover só esta opção' : 'Remover do catálogo'}</button>
              <p style={{ color: 'var(--dim)', fontSize: 12.5, marginTop: 6 }}>O histórico de vendas deste produto continua guardado.</p>
            </form>
          )}
        </div>
      </div>
    </>
  )
}
