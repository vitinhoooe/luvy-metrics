'use client'
import Link from 'next/link'
import { useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import { brl, paraNumero, qtd } from '@/lib/formato'
import { mudarMes, nomeMes, pct, type Membro, type Resumo } from '@/lib/equipe'
import { gerarConvite, mudarSituacao, salvarMembro } from './acoes'

const VAZIO: Resumo = { vendas: 0, total: 0, comissao: 0 }

function Formulario({ m, fechar, simular }: { m?: Membro; fechar: () => void; simular?: boolean }) {
  const [f, setF] = useState({ nome: m?.nome ?? '', comissao: m ? String(m.comissao).replace('.', ',') : '', desconto: m ? String(m.desconto_max).replace('.', ',') : '10' })
  const [erro, setErro] = useState<string | null>(null)
  const [pendente, iniciar] = useTransition()
  const router = useRouter()
  const chave = m?.id ?? 'nova'
  function salvar(e: React.FormEvent) {
    e.preventDefault(); setErro(null)
    const numero = (v: string) => (v.trim() ? paraNumero(v) ?? NaN : 0)
    iniciar(async () => {
      const r = simular ? {} as { erro?: string } : await salvarMembro(m?.id ?? null, { nome: f.nome, comissao: numero(f.comissao), desconto_max: numero(f.desconto) })
      if (r.erro) return setErro(r.erro)
      router.refresh(); fechar()
    })
  }
  return (
    <form onSubmit={salvar} className="lv-form">
      <div className="lv-campo"><label htmlFor={`nome-${chave}`}>Nome</label><input id={`nome-${chave}`} className="lv-input" required minLength={2} maxLength={60} value={f.nome} onChange={(e) => setF({ ...f, nome: e.target.value })} /></div>
      <div className="linha">
        <div className="lv-campo"><label htmlFor={`com-${chave}`}>Comissão (%)</label><input id={`com-${chave}`} className="lv-input mono" inputMode="decimal" placeholder="0" value={f.comissao} onChange={(e) => setF({ ...f, comissao: e.target.value })} /></div>
        <div className="lv-campo"><label htmlFor={`des-${chave}`}>Desconto máximo (%)</label><input id={`des-${chave}`} className="lv-input mono" inputMode="decimal" placeholder="0" value={f.desconto} onChange={(e) => setF({ ...f, desconto: e.target.value })} /></div>
      </div>
      <p style={{ color: 'var(--dim)', fontSize: 13 }}>A comissão nova vale para as próximas vendas. O desconto máximo é o que ela pode dar sozinha, sem você.</p>
      {erro && <p className="lv-msg erro" role="alert">{erro}</p>}
      <div className="lv-acoes"><button className="lv-btn" disabled={pendente}>{pendente ? 'Salvando…' : 'Salvar'}</button><button type="button" className="lv-btn fant" onClick={fechar}>Fechar</button></div>
    </form>
  )
}

function Cartao({ m, r, loja, simular, podeEditar }: { m: Membro; r: Resumo; loja: string; simular?: boolean; podeEditar: boolean }) {
  const [editar, setEditar] = useState(false)
  const [link, setLink] = useState<string | null>(null)
  const [copiado, setCopiado] = useState(false)
  const [confirma, setConfirma] = useState(false)
  const [erro, setErro] = useState<string | null>(null)
  const [pendente, iniciar] = useTransition()
  const router = useRouter()
  const convidar = () => iniciar(async () => {
    setErro(null); setCopiado(false)
    const x = simular ? { link: 'https://luvymetrics.com.br/convite/exemplo' } as { link?: string; erro?: string } : await gerarConvite(m.id)
    if (x.erro) setErro(x.erro); else setLink(x.link ?? null)
  })
  const situacao = (ativo: boolean) => iniciar(async () => {
    setErro(null)
    const x = simular ? {} as { erro?: string } : await mudarSituacao(m.id, ativo)
    if (x.erro) return setErro(x.erro)
    setConfirma(false); setLink(null); router.refresh()
  })
  const texto = `Oi! Este é o seu acesso para registrar vendas da ${loja}: ${link}\nCrie a sua senha pelo link. Ele vale por 7 dias e só funciona uma vez.`
  return (
    <div className="lv-card">
      <div className="lv-equipe-topo">
        <div><h2>{m.nome}</h2><p>Comissão {pct(m.comissao)} · {m.desconto_max > 0 ? `desconto até ${pct(m.desconto_max)}` : 'sem desconto'}</p></div>
        {!m.ativo ? <span className="lv-selo erro">desligada</span> : m.conectada ? <span className="lv-selo ok">com acesso</span> : <span className="lv-selo">sem acesso</span>}
      </div>
      <div className="lv-lista">
        <div><span>{qtd(r.vendas, 'venda', 'vendas')} no mês</span><span className="fim">{brl(r.total)}</span></div>
        <div><strong>Comissão do mês</strong><span className="fim"><strong>{brl(r.comissao)}</strong></span></div>
      </div>
      {editar ? <div style={{ marginTop: 14 }}><Formulario m={m} fechar={() => setEditar(false)} simular={simular} /></div> : (
        <div className="lv-acoes" style={{ marginTop: 14 }}>
          {m.ativo && !m.conectada && <button type="button" className="lv-btn pq" disabled={pendente || !podeEditar} onClick={convidar}>{m.convite_ate || link ? 'Gerar outro link' : 'Dar acesso'}</button>}
          {m.ativo && <button type="button" className="lv-btn sec pq" disabled={!podeEditar} onClick={() => setEditar(true)}>Editar</button>}
          {m.ativo ? <button type="button" className="lv-btn fant pq" onClick={() => setConfirma(true)}>Desligar</button>
            : <button type="button" className="lv-btn sec pq" disabled={pendente || !podeEditar} onClick={() => situacao(true)}>Voltar para a equipe</button>}
        </div>
      )}
      {link && (
        <div className="lv-equipe-link">
          <label htmlFor={`link-${m.id}`}>Link de acesso da {m.nome}</label>
          <input id={`link-${m.id}`} className="lv-input mono" readOnly value={link} onFocus={(e) => e.target.select()} />
          <div className="lv-acoes">
            <button type="button" className="lv-btn pq" onClick={async () => { try { await navigator.clipboard.writeText(link); setCopiado(true) } catch { setErro('Não deu para copiar. Selecione o link e copie.') } }}>{copiado ? 'Copiado' : 'Copiar link'}</button>
            <a className="lv-btn lv-btn-zap pq" target="_blank" rel="noopener noreferrer" href={`https://wa.me/?text=${encodeURIComponent(texto)}`}>Mandar no WhatsApp</a>
          </div>
          <p>Vale por 7 dias e só funciona uma vez. Mande só para ela.</p>
        </div>
      )}
      {confirma && (
        <div className="lv-equipe-link">
          <p><strong>Desligar {m.nome}?</strong> O acesso para na hora. As vendas e a comissão dela continuam aqui.</p>
          <div className="lv-acoes"><button type="button" className="lv-btn perigo pq" disabled={pendente} onClick={() => situacao(false)}>Sim, desligar</button><button type="button" className="lv-btn fant pq" onClick={() => setConfirma(false)}>Não</button></div>
        </div>
      )}
      {erro && <p className="lv-msg erro" role="alert" style={{ marginTop: 10 }}>{erro}</p>}
    </div>
  )
}

export function Equipe({ membros, resumos, mes, atual, loja, simular, podeEditar }: { membros: Membro[]; resumos: Record<string, Resumo>; mes: string; atual: string; loja: string; simular?: boolean; podeEditar: boolean }) {
  const [nova, setNova] = useState(membros.length === 0)
  const base = simular ? '/previa/equipe' : '/equipe'
  // desligada só aparece no mês em que vendeu, ou no atual para poder voltar
  const lista = membros.filter((m) => m.ativo || resumos[m.id] || mes === atual)
  const soma = Object.values(resumos).reduce((s, r) => s + r.comissao, 0)
  return (
    <>
      <div className="lv-equipe-mes">
        <Link className="lv-btn sec pq" href={`${base}?m=${mudarMes(mes, -1)}`} aria-label="Mês anterior">←</Link>
        <strong>{nomeMes(mes)}</strong>
        {mes < atual && <Link className="lv-btn sec pq" href={`${base}?m=${mudarMes(mes, 1)}`} aria-label="Próximo mês">→</Link>}
        <span>Comissões do mês: <b>{brl(soma)}</b></span>
        {!nova && <button type="button" className="lv-btn pq" disabled={!podeEditar} onClick={() => setNova(true)}>Nova vendedora</button>}
      </div>
      <div className="lv-grid c2" style={{ alignItems: 'start' }}>
        {nova && <div className="lv-card"><h2>Nova vendedora</h2><Formulario fechar={() => setNova(false)} simular={simular} /></div>}
        {lista.map((m) => <Cartao key={m.id} m={m} r={resumos[m.id] ?? VAZIO} loja={loja} simular={simular} podeEditar={podeEditar} />)}
      </div>
      <p style={{ color: 'var(--dim)', fontSize: 13, marginTop: 16, maxWidth: 720 }}>A comissão é calculada sobre o valor da venda, já com o desconto. Venda cancelada não conta, e o que voltou em troca é descontado. No fiado, ela conta na data da venda.</p>
    </>
  )
}
