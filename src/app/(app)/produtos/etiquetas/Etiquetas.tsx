'use client'
import Link from 'next/link'
import { useMemo, useState, useTransition } from 'react'
import { barras128, codigoInterno } from '@/lib/codigo128'
import { FORMATOS, LEITURA_MINIMA, larguraModulo, paginar, type Formato } from '@/lib/etiquetas'
import { achou } from '@/lib/busca'
import { brl, qtd } from '@/lib/formato'
import { Icone } from '@/components/Icone'
import { AreaImpressao, useGuardado } from '@/components/Imprimir'
import { criarCodigos } from './acoes'

export type ProdEtiqueta = { id: string; nome: string; preco: number; codigo_barras: string | null; quantidade: number; categoria: string | null; palavras?: string | null }
type Opcoes = { loja: string | null; preco: boolean }

const MAX = 1000
const IDS = FORMATOS.map((f) => f.id)

function Etiqueta({ p, f, o }: { p: ProdEtiqueta; f: Formato; o: Opcoes }) {
  const b = p.codigo_barras ? barras128(p.codigo_barras) : null
  // nome comprido encurta, mas a cor e o tamanho aparecem sempre
  const [base, ...fim] = p.nome.split(' · ')
  const m = b ? larguraModulo(f, b.modulos) : 0
  return (
    <div className="lv-etq" style={{ width: `${f.larg}mm`, height: `${f.alt}mm`, fontSize: `${Math.min(f.alt / 11, 2.5)}mm` }}>
      {o.loja && <span className="loja">{o.loja}</span>}
      <span className="nome"><span>{base}</span>{fim.length > 0 && <b>&nbsp;· {fim.join(' · ')}</b>}</span>
      {b && (
        <svg viewBox={`-10 0 ${b.modulos + 20} 10`} preserveAspectRatio="none" shapeRendering="crispEdges" style={{ width: `${(b.modulos + 20) * m}mm` }} aria-hidden>
          {b.barras.map((x) => <rect key={x.x} x={x.x} y={0} width={x.l} height={10} />)}
        </svg>
      )}
      <span className="pe"><span>{p.codigo_barras}</span>{o.preco && p.preco > 0 && <strong>{brl(p.preco)}</strong>}</span>
    </div>
  )
}

export function Etiquetas({ produtos, loja, podeEditar, inicial, simular }: { produtos: ProdEtiqueta[]; loja: string; podeEditar: boolean; inicial?: string; simular?: boolean }) {
  const [codigos, setCodigos] = useState<Record<string, string>>({})
  const [qtds, setQtds] = useState<Record<string, number>>(() => {
    const p = produtos.find((x) => x.id === inicial)
    return p ? { [p.id]: Math.max(1, Math.min(p.quantidade, 200)) } : {}
  })
  const [busca, setBusca] = useState('')
  const [formatoId, setFormato] = useGuardado('lv-etiqueta', FORMATOS[0].id, IDS)
  const [comLoja, setComLoja] = useState(true)
  const [comPreco, setComPreco] = useState(true)
  const [pular, setPular] = useState(0)
  const [erro, setErro] = useState<string | null>(null)
  const [pendente, iniciar] = useTransition()

  const lista = useMemo(() => produtos.map((p) => ({ ...p, codigo_barras: p.codigo_barras ?? codigos[p.id] ?? null })), [produtos, codigos])
  const t = busca.trim()
  const achados = t ? lista.filter((p) => p.codigo_barras === t || achou(t, p.nome, p.categoria, p.palavras)) : lista
  const f = FORMATOS.find((x) => x.id === formatoId) ?? FORMATOS[0]
  const o: Opcoes = { loja: comLoja ? loja : null, preco: comPreco }

  const escolhidos = lista.filter((p) => (qtds[p.id] ?? 0) > 0)
  const semCodigo = escolhidos.filter((p) => !p.codigo_barras)
  const invalidos = escolhidos.filter((p) => p.codigo_barras && !barras128(p.codigo_barras))
  const prontos = escolhidos.filter((p) => p.codigo_barras && barras128(p.codigo_barras))
  const apertados = prontos.filter((p) => larguraModulo(f, barras128(p.codigo_barras!)!.modulos) < LEITURA_MINIMA)
  const total = prontos.reduce((s, p) => s + qtds[p.id], 0)
  const paginas = useMemo(
    () => (total > MAX ? [] : paginar(prontos.flatMap((p) => Array<ProdEtiqueta>(qtds[p.id]).fill(p)), f, f.linhas > 1 ? pular : 0)),
    // prontos sai de lista + qtds
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [lista, qtds, f, pular, total],
  )

  const mudar = (id: string, n: number) => setQtds((q) => ({ ...q, [id]: Math.max(0, Math.min(Math.round(n) || 0, 999)) }))

  function criar() {
    setErro(null)
    iniciar(async () => {
      const ids = semCodigo.map((p) => p.id)
      const r = simular ? { codigos: Object.fromEntries(ids.map((i) => [i, codigoInterno()])) } : await criarCodigos(ids)
      setCodigos((c) => ({ ...c, ...r.codigos }))
      if ('erro' in r && r.erro) setErro(r.erro)
    })
  }

  if (!produtos.length) {
    return <div className="lv-card lv-vazio"><h3>Cadastre produtos primeiro</h3><p>As etiquetas saem do seu estoque.</p><div className="lv-acoes"><Link href="/produtos/novo" className="lv-btn">Novo produto</Link></div></div>
  }

  return (
    <div className="lv-pdv">
      <div>
        <div className="lv-filtros">
          <input className="lv-input" value={busca} onChange={(e) => setBusca(e.target.value)} placeholder="Buscar por nome, categoria ou código" aria-label="Buscar" />
          <button type="button" className="lv-btn sec" onClick={() => setQtds((q) => ({ ...q, ...Object.fromEntries(achados.map((p) => [p.id, Math.min(p.quantidade, 999)])) }))}>Uma por peça em estoque</button>
          {escolhidos.length > 0 && <button type="button" className="lv-btn fant" onClick={() => setQtds({})}>Limpar</button>}
        </div>
        <div className="lv-tabela-wrap">
          <table className="lv-tabela">
            <thead><tr><th>Produto</th><th className="dir">Estoque</th><th className="dir esconde-cel">Preço</th><th className="dir">Etiquetas</th></tr></thead>
            <tbody>
              {achados.slice(0, 100).map((p) => (
                <tr key={p.id} className={qtds[p.id] ? 'marcada' : undefined}>
                  <td><strong>{p.nome}</strong><div className="sub">{p.codigo_barras ?? 'sem código de barras'}</div></td>
                  <td className="dir">{p.quantidade}</td>
                  <td className="dir esconde-cel">{p.preco > 0 ? brl(p.preco) : '—'}</td>
                  <td className="dir"><input className="lv-input lv-etq-qtd" type="number" min={0} max={999} value={qtds[p.id] || ''} placeholder="0" onChange={(e) => mudar(p.id, Number(e.target.value))} aria-label={`Etiquetas de ${p.nome}`} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {achados.length > 100 && <p style={{ color: 'var(--dim)', fontSize: 13, marginTop: 10 }}>Mostrando 100 de {achados.length}. Use a busca para achar os outros.</p>}
        {achados.length === 0 && <p style={{ color: 'var(--dim)', marginTop: 12 }}>Nenhum produto encontrado.</p>}
      </div>

      <aside className="lv-card lv-carrinho" aria-label="Impressão">
        <h2>Imprimir <small>{qtd(total, 'etiqueta', 'etiquetas')}</small></h2>
        <div className="lv-campo">
          <label htmlFor="formato">Tamanho da etiqueta</label>
          <select id="formato" className="lv-input" value={f.id} onChange={(e) => setFormato(e.target.value)}>
            {FORMATOS.map((x) => <option key={x.id} value={x.id}>{x.nome}</option>)}
          </select>
          <small>Para {f.dica}.</small>
        </div>
        {f.linhas > 1 && (
          <div className="lv-campo" style={{ marginTop: 12 }}>
            <label htmlFor="pular">Etiquetas já usadas na folha</label>
            <input id="pular" className="lv-input" type="number" min={0} max={f.colunas * f.linhas - 1} value={pular || ''} placeholder="0" onChange={(e) => setPular(Math.max(0, Math.min(Math.round(Number(e.target.value)) || 0, f.colunas * f.linhas - 1)))} />
          </div>
        )}
        <div className="lv-chips" style={{ margin: '14px 0' }}>
          <label className="lv-chip"><input type="checkbox" checked={comPreco} onChange={(e) => setComPreco(e.target.checked)} />Mostrar preço</label>
          <label className="lv-chip"><input type="checkbox" checked={comLoja} onChange={(e) => setComLoja(e.target.checked)} />Nome da loja</label>
        </div>
        <div className="lv-papel-fundo">
          {prontos[0] ? <Etiqueta p={prontos[0]} f={f} o={o} /> : <p>{semCodigo.length ? 'Crie o código de barras para ver a etiqueta.' : 'Escolha quantas etiquetas quer de cada produto.'}</p>}
        </div>
        {semCodigo.length > 0 && (
          <div className="lv-msg alerta" style={{ marginTop: 12 }}>
            <p style={{ marginBottom: 8 }}>{qtd(semCodigo.length, 'produto escolhido não tem', 'produtos escolhidos não têm')} código de barras.</p>
            <button type="button" className="lv-btn sec pq" onClick={criar} disabled={!podeEditar || pendente}>{pendente ? 'Criando…' : 'Criar código para eles'}</button>
          </div>
        )}
        {invalidos.length > 0 && <p className="lv-msg erro" style={{ marginTop: 12 }}>O código de {invalidos[0].nome} tem acento ou símbolo que não vira código de barras. Troque no cadastro do produto.</p>}
        {apertados.length > 0 && <p className="lv-msg alerta" style={{ marginTop: 12 }}>O código de {apertados[0].nome} é longo para esta etiqueta e o leitor pode falhar. Prefira uma maior.</p>}
        {total > MAX && <p className="lv-msg erro" style={{ marginTop: 12 }}>Imprima até {MAX} etiquetas por vez.</p>}
        {erro && <p className="lv-msg erro" role="alert" style={{ marginTop: 12 }}>{erro}</p>}
        <button type="button" className="lv-btn grande cheio" style={{ marginTop: 14 }} disabled={total === 0 || total > MAX} onClick={() => window.print()}><Icone nome="imprimir" />Imprimir {qtd(total, 'etiqueta', 'etiquetas')}</button>
        <p style={{ color: 'var(--dim)', fontSize: 12.5, marginTop: 10 }}>Na janela de impressão, deixe Margens em “Nenhuma” e Escala em 100. Imprima uma e teste com o leitor antes de fazer todas.</p>
      </aside>

      <AreaImpressao pagina={`size:${f.pagLarg}mm ${f.pagAlt}mm;margin:0`}>
        {paginas.map((pag, i) => (
          <div key={i} className="lv-etq-pagina" style={{ width: `${f.pagLarg}mm`, height: `${f.pagAlt - 0.3}mm`, padding: `${f.margemY}mm 0 0 ${f.margemX}mm`, gridTemplateColumns: `repeat(${f.colunas}, ${f.larg}mm)`, columnGap: `${f.vaoX}mm`, gridAutoRows: `${f.linhas > 1 ? f.alt : f.alt - 0.3}mm` }}>
            {pag.map((p, j) => (p ? <Etiqueta key={j} p={p} f={f} o={o} /> : <div key={j} />))}
          </div>
        ))}
      </AreaImpressao>
    </div>
  )
}
