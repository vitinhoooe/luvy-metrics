'use client'
import { useActionState, useState } from 'react'
import { Enviar, Mensagem } from '@/components/Enviar'
import { brl, paraNumero } from '@/lib/formato'
import { RAMOS, type Ramo } from '@/lib/ramos'
import { TAMANHOS_PRONTOS, chaveComb, combinar, lerLista, MAX_VARIACOES } from '@/lib/variacoes'
import { adicionarVariacao, movimentar, salvarProduto } from './acoes'

export type ProdutoForm = {
  id?: string
  nome?: string
  categoria?: string | null
  codigo_barras?: string | null
  sku?: string | null
  fornecedor?: string | null
  custo?: number
  preco?: number
  quantidade?: number
  estoque_minimo?: number
  na_vitrine?: boolean
  descricao?: string | null
  palavras?: string | null
  destaque?: boolean
  fotos?: string[]
  grupo?: string | null
  grupo_nome?: string | null
  cor?: string | null
  tamanho?: string | null
}

const dinheiro = (v?: number) => (v || v === 0 ? String(v).replace('.', ',') : '')

export function FormProduto({ p = {}, ramo, podeEditar, salvo }: { p?: ProdutoForm; ramo: Ramo; podeEditar: boolean; salvo?: boolean }) {
  const [estado, acao] = useActionState(salvarProduto, salvo ? { ok: 'Produto salvo. Cadastre o próximo.' } : null)
  const [custo, setCusto] = useState(dinheiro(p.custo))
  const [preco, setPreco] = useState(dinheiro(p.preco))
  const c = paraNumero(custo) ?? 0
  const v = paraNumero(preco) ?? 0
  const margem = v > 0 ? ((v - c) / v) * 100 : null
  const novo = !p.id
  const [variar, setVariar] = useState(false)

  return (
    <form action={acao} className="lv-form" key={p.id ?? (salvo ? 'novo-salvo' : 'novo')}>
      {p.id && <input type="hidden" name="id" value={p.id} />}
      <fieldset disabled={!podeEditar} style={{ border: 0, display: 'grid', gap: 14 }}>
        <div className="lv-campo">
          <label htmlFor="nome">Nome do produto</label>
          <input id="nome" name="nome" className="lv-input" defaultValue={p.grupo ? p.grupo_nome ?? p.nome : p.nome} maxLength={160} required autoFocus={novo} />
        </div>
        {p.grupo && (
          <div className="linha">
            <div className="lv-campo"><label htmlFor="cor">Cor</label><input id="cor" name="cor" className="lv-input" defaultValue={p.cor ?? ''} maxLength={40} /></div>
            <div className="lv-campo"><label htmlFor="tamanho">Tamanho</label><input id="tamanho" name="tamanho" className="lv-input" defaultValue={p.tamanho ?? ''} maxLength={20} /></div>
          </div>
        )}
        <div className="linha">
          <div className="lv-campo">
            <label htmlFor="categoria">Categoria</label>
            <input id="categoria" name="categoria" className="lv-input" defaultValue={p.categoria ?? ''} list="categorias" maxLength={60} />
            <datalist id="categorias">{RAMOS[ramo].categorias.map((x) => <option key={x} value={x} />)}</datalist>
          </div>
          {!variar && <div className="lv-campo">
            <label htmlFor="codigo_barras">Código de barras</label>
            <input id="codigo_barras" name="codigo_barras" className="lv-input" defaultValue={p.codigo_barras ?? ''} inputMode="numeric" maxLength={40} />
          </div>}
        </div>
        <div className="linha">
          <div className="lv-campo">
            <label htmlFor="custo">Custo (R$)</label>
            <input id="custo" name="custo" className="lv-input mono" inputMode="decimal" value={custo} onChange={(e) => setCusto(e.target.value)} placeholder="0,00" />
          </div>
          <div className="lv-campo">
            <label htmlFor="preco">Preço de venda (R$)</label>
            <input id="preco" name="preco" className="lv-input mono" inputMode="decimal" value={preco} onChange={(e) => setPreco(e.target.value)} placeholder="0,00" />
          </div>
          <div className="lv-campo">
            <span className="lv-rotulo">Lucro por unidade</span>
            <div className="lv-input mono" style={{ display: 'flex', alignItems: 'center', background: 'var(--soft)', color: v > 0 && v <= c ? 'var(--err)' : 'inherit' }}>
              {v > 0 ? `${brl(v - c)} · ${margem!.toFixed(0)}%` : '—'}
            </div>
          </div>
        </div>
        <div className="linha">
          {novo && !variar && (
            <div className="lv-campo">
              <label htmlFor="quantidade">Quantidade em estoque</label>
              <input id="quantidade" name="quantidade" className="lv-input mono" inputMode="numeric" defaultValue="0" />
            </div>
          )}
          {novo && !variar && ramo === 'maquiagem' && (
            <div className="lv-campo">
              <label htmlFor="validade">Validade</label>
              <input id="validade" name="validade" type="date" className="lv-input" min="2020-01-01" max="2099-12-31" />
            </div>
          )}
          <div className="lv-campo">
            <label htmlFor="estoque_minimo">Avisar quando restar</label>
            <input id="estoque_minimo" name="estoque_minimo" className="lv-input mono" inputMode="numeric" defaultValue={p.estoque_minimo ?? 2} />
          </div>
          <div className="lv-campo">
            <label htmlFor="fornecedor">Fornecedor</label>
            <input id="fornecedor" name="fornecedor" className="lv-input" defaultValue={p.fornecedor ?? ''} maxLength={80} />
          </div>
        </div>
        {novo && (
          <label className="lv-check">
            <input type="checkbox" name="variar" checked={variar} onChange={(e) => setVariar(e.target.checked)} />
            <span>Este produto tem tamanhos ou cores</span>
          </label>
        )}
        {novo && variar && <Grade />}
        <div className="lv-campo">
          <label htmlFor="sku">Código interno (SKU)</label>
          <input id="sku" name="sku" className="lv-input" defaultValue={p.sku ?? ''} maxLength={40} style={{ maxWidth: 260 }} />
        </div>
        <div className="lv-campo">
          <label htmlFor="descricao">Descrição na vitrine</label>
          <textarea id="descricao" name="descricao" rows={3} maxLength={1000} defaultValue={p.descricao ?? ''} placeholder={RAMOS[ramo].ex.descricao} />
          <small>Aparece quando a cliente toca no produto. Conte para que serve, tamanho e cuidados.</small>
        </div>
        <div className="lv-campo">
          <label htmlFor="palavras">Palavras para a busca</label>
          <input id="palavras" name="palavras" className="lv-input" defaultValue={p.palavras ?? ''} maxLength={300} placeholder={RAMOS[ramo].ex.palavras} />
          <small>Separe por vírgula. Não aparecem na vitrine, mas o produto é encontrado quando alguém busca por elas.</small>
        </div>
        <label className="lv-check">
          <input type="checkbox" name="na_vitrine" defaultChecked={p.na_vitrine ?? true} />
          <span>Mostrar na vitrine online</span>
        </label>
        <label className="lv-check">
          <input type="checkbox" name="destaque" defaultChecked={p.destaque ?? false} />
          <span>Destaque: aparece primeiro na vitrine, com selo</span>
        </label>
        {p.grupo && (
          <label className="lv-check">
            <input type="checkbox" name="aplicar" defaultChecked />
            <span>Usar o mesmo preço, custo, categoria, fornecedor, descrição e vitrine em todos os tamanhos e cores</span>
          </label>
        )}
        <Mensagem estado={estado} />
        <div className="lv-acoes">
          <Enviar>{novo ? 'Cadastrar produto' : 'Salvar alterações'}</Enviar>
          {novo && <button type="submit" name="outro" value="1" className="lv-btn sec">Salvar e cadastrar outro</button>}
        </div>
      </fieldset>
    </form>
  )
}

/** Tamanhos e cores de um produto novo: escolhe as opções e diz quanto tem de cada combinação. */
function Grade() {
  const [cores, setCores] = useState('')
  const [tamanhos, setTamanhos] = useState('')
  const [qtds, setQtds] = useState<Record<string, string>>({})
  const lista = lerLista(tamanhos, 20)
  const combs = combinar(lerLista(cores, 40), lista)
  const alternar = (t: string) => setTamanhos((lista.includes(t) ? lista.filter((x) => x !== t) : [...lista, t]).join(', '))
  return (
    <div className="lv-grade-var">
      <div className="lv-campo">
        <label htmlFor="tamanhos">Tamanhos</label>
        <div className="lv-chips">{TAMANHOS_PRONTOS.map((t) => <button key={t} type="button" className={`lv-chip${lista.includes(t) ? ' on' : ''}`} aria-pressed={lista.includes(t)} onClick={() => alternar(t)}>{t}</button>)}</div>
        <input id="tamanhos" name="tamanhos" className="lv-input" value={tamanhos} onChange={(e) => setTamanhos(e.target.value)} placeholder="Ou escreva: 42, 44, 46" maxLength={300} />
      </div>
      <div className="lv-campo">
        <label htmlFor="cores">Cores</label>
        <input id="cores" name="cores" className="lv-input" value={cores} onChange={(e) => setCores(e.target.value)} placeholder="Ex.: Preto, Vermelho, Nude" maxLength={300} />
        <small>Separe por vírgula. Se o produto só tem tamanho, deixe vazio.</small>
      </div>
      {combs.length > MAX_VARIACOES && <p className="lv-msg erro">São {combs.length} combinações. O máximo por produto é {MAX_VARIACOES}.</p>}
      {combs.length > 0 && combs.length <= MAX_VARIACOES && (
        <div className="lv-campo">
          <span className="lv-rotulo">Quanto você tem de cada um</span>
          <div className="lv-grade-qtds">
            {combs.map((c, i) => {
              const k = chaveComb(c)
              const nome = [c.cor, c.tamanho].filter(Boolean).join(' · ')
              return <label key={k}><span>{nome}</span><input name={`q_${i}`} className="lv-input mono" inputMode="numeric" placeholder="0" value={qtds[k] ?? ''} onChange={(e) => setQtds({ ...qtds, [k]: e.target.value })} aria-label={`Quantidade de ${nome}`} /></label>
            })}
          </div>
          <small>Cada um tem o próprio estoque. O código de barras você cria depois, em Etiquetas.</small>
        </div>
      )}
    </div>
  )
}

/** Na tela do produto: acrescenta mais um tamanho ou cor. */
export function FormVariacao({ id, temGrupo, podeEditar }: { id: string; temGrupo: boolean; podeEditar: boolean }) {
  const [estado, acao] = useActionState(adicionarVariacao, null)
  return (
    <form action={acao} className="lv-form">
      <input type="hidden" name="id" value={id} />
      <fieldset disabled={!podeEditar} style={{ border: 0, display: 'grid', gap: 12 }}>
        {!temGrupo && (
          <div>
            <span className="lv-rotulo">O que você já tem cadastrado é</span>
            <div className="linha" style={{ marginTop: 6 }}>
              <input name="cor_atual" className="lv-input" maxLength={40} placeholder="Cor (ex.: Preto)" aria-label="Cor do produto atual" />
              <input name="tamanho_atual" className="lv-input" maxLength={20} placeholder="Tamanho (ex.: M)" aria-label="Tamanho do produto atual" />
            </div>
          </div>
        )}
        <div>
          <span className="lv-rotulo">Adicionar opção</span>
          <div className="linha" style={{ marginTop: 6 }}>
            <input name="nova_cor" className="lv-input" maxLength={40} placeholder="Cor" aria-label="Cor nova" />
            <input name="novo_tamanho" className="lv-input" maxLength={20} placeholder="Tamanho" aria-label="Tamanho novo" />
            <input name="quantidade" className="lv-input mono" inputMode="numeric" placeholder="Quantidade" aria-label="Quantidade da opção nova" />
          </div>
        </div>
        <Mensagem estado={estado} />
        <div><Enviar>Adicionar</Enviar></div>
      </fieldset>
    </form>
  )
}

export function FormMovimento({ id, atual, podeEditar }: { id: string; atual: number; podeEditar: boolean }) {
  const [estado, acao] = useActionState(movimentar, null)
  const [tipo, setTipo] = useState<'entrada' | 'saida' | 'ajuste'>('entrada')
  return (
    <form action={acao} className="lv-form">
      <input type="hidden" name="id" value={id} />
      <input type="hidden" name="atual" value={atual} />
      <input type="hidden" name="tipo" value={tipo} />
      <fieldset disabled={!podeEditar} style={{ border: 0, display: 'grid', gap: 12 }}>
        <div className="lv-chips">
          {([['entrada', 'Chegou mercadoria'], ['saida', 'Saída / perda'], ['ajuste', 'Contei o estoque']] as const).map(([t, n]) => (
            <button key={t} type="button" className={`lv-chip${tipo === t ? ' on' : ''}`} onClick={() => setTipo(t)}>{n}</button>
          ))}
        </div>
        <div className="linha">
          <div className="lv-campo">
            <label htmlFor="mov-qtd">{tipo === 'ajuste' ? 'Quantidade real na prateleira' : 'Quantidade'}</label>
            <input id="mov-qtd" name="quantidade" className="lv-input mono" inputMode="numeric" required />
          </div>
          {tipo === 'entrada' && (
            <div className="lv-campo">
              <label htmlFor="mov-validade">Validade, se tiver</label>
              <input id="mov-validade" name="validade" type="date" className="lv-input" min="2020-01-01" max="2099-12-31" />
            </div>
          )}
          <div className="lv-campo">
            <label htmlFor="mov-motivo">Observação</label>
            <input id="mov-motivo" name="motivo" className="lv-input" maxLength={120} placeholder={tipo === 'saida' ? 'Ex.: avaria, brinde' : 'Opcional'} />
          </div>
        </div>
        <Mensagem estado={estado} />
        <div><Enviar>Registrar</Enviar></div>
      </fieldset>
    </form>
  )
}
