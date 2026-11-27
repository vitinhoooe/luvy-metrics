import Link from 'next/link'
import { brl } from '@/lib/formato'
import { DIAS, DIAS_CURTO, TRIMESTRES, nomeMes, type Analise } from '@/lib/relatorio'

const pct = (v: number) => `${Math.abs(v) < 10 ? Math.abs(v).toFixed(1).replace('.', ',') : Math.round(Math.abs(v))}%`

function Var({ v, texto }: { v: number | null; texto?: string }) {
  if (v === null) return <span className="lv-var neutro">{texto ? `sem base ${texto}` : '—'}</span>
  const cls = Math.abs(v) < 0.5 ? 'neutro' : v > 0 ? 'sobe' : 'cai'
  return <span className={`lv-var ${cls}`}>{cls === 'sobe' ? '▲' : cls === 'cai' ? '▼' : '='} {pct(v)}{texto ? ` ${texto}` : ''}</span>
}

const ROTULO = { hoje: 'Hoje', semana: 'Esta semana', mes: 'Este mês', ano: 'Este ano' } as const

/** Histórico e estatísticas de vendas. Server component: recebe a análise pronta. */
export function HistoricoVendas({ a, agora, importar }: { a: Analise; agora: Date; importar: string }) {
  const dia = agora.toLocaleDateString('pt-BR', { day: 'numeric', timeZone: 'America/Sao_Paulo' })
  const ano = Number(agora.toLocaleDateString('pt-BR', { year: 'numeric', timeZone: 'America/Sao_Paulo' }))
  const compara = { hoje: 'vs ontem até esta hora', semana: 'vs semana passada até hoje', mes: `vs mês passado até o dia ${dia}`, ano: `vs ${ano - 1} até hoje` }

  if (!a.primeira) {
    return (
      <div className="lv-card lv-vazio">
        <h3>Ainda não tem vendas para analisar</h3>
        <p>Assim que você vender na loja, no site ou registrar vendas do WhatsApp, os gráficos aparecem aqui. Para ver os meses anteriores desde já, importe as vendas antigas.</p>
        <div className="lv-acoes"><Link href={importar} className="lv-btn">Importar vendas antigas</Link></div>
      </div>
    )
  }

  const maxMes = Math.max(1, ...a.meses.map((m) => m.total))
  const maxDia = Math.max(1, ...a.dias.map((d) => d.media))
  const frases: string[] = []
  if (a.dozeAntes > 0) frases.push(`Nos últimos 12 meses a loja vendeu ${brl(a.doze)}, ${a.doze >= a.dozeAntes ? 'mais' : 'menos'} que nos 12 meses anteriores (${brl(a.dozeAntes)}).`)
  else frases.push(`Nos últimos 12 meses a loja vendeu ${brl(a.doze)}.`)
  if (a.melhorMes) frases.push(`O melhor mês foi ${nomeMes(a.melhorMes.mes, true)}, com ${brl(a.melhorMes.total)}.`)
  if (a.melhorDia && a.piorDia && a.melhorDia.dia !== a.piorDia.dia) frases.push(`${DIAS[a.melhorDia.dia]} é o dia mais forte (média de ${brl(a.melhorDia.media)}); ${DIAS[a.piorDia.dia].toLowerCase()} é o mais fraco (${brl(a.piorDia.media)}).`)
  if (a.pico && a.totalComHora > 0) frases.push(`Das ${a.pico.de}h às ${a.pico.ate}h saem ${Math.round((a.pico.vendas / a.totalComHora) * 100)}% das vendas: é o horário para estar na loja e responder rápido no WhatsApp.`)
  const emAlta = a.trimestres.flatMap((t) => t.top.filter((p) => p.emAlta).map((p) => ({ ...p, tri: t.tri })))
  if (emAlta[0]) frases.push(`${emAlta[0].nome} vende bem mais de ${TRIMESTRES[emAlta[0].tri].toLowerCase()}: vale reforçar o estoque antes dessa época.`)

  return (
    <div className="lv-hist">
      <div className="lv-grid c4">
        {a.resumo.map((r) => (
          <div key={r.id} className={`lv-kpi${r.id === 'mes' ? ' destaque' : ''}`}>
            <span>{ROTULO[r.id]}</span>
            <strong>{brl(r.total)}</strong>
            <Var v={r.variacao} texto={compara[r.id]} />
            <small>{r.vendas} {r.vendas === 1 ? 'venda' : 'vendas'} · lucro {brl(r.lucro)}</small>
          </div>
        ))}
      </div>

      <section className="lv-card lv-hist-frases">
        <h2>O que os números mostram</h2>
        <ul>{frases.map((f) => <li key={f}>{f}</li>)}</ul>
        <small>Com base nas suas vendas desde {new Date(a.primeira + 'T12:00:00').toLocaleDateString('pt-BR', { month: 'long', year: 'numeric' })}. Vendas canceladas não entram.</small>
      </section>

      <section className="lv-card">
        <div className="lv-hist-topo">
          <div><h2>Mês a mês</h2><p>Faturamento dos últimos 12 meses. O mês atual ainda está em andamento.</p></div>
          <div className="lv-hist-total"><span>12 meses</span><strong>{brl(a.doze)}</strong>{a.dozeAntes > 0 && <Var v={((a.doze - a.dozeAntes) / a.dozeAntes) * 100} texto="vs 12 anteriores" />}</div>
        </div>
        <div className="lv-hist-barras" role="img" aria-label="Gráfico de faturamento por mês">
          {a.meses.map((m) => (
            <div key={m.mes} className={`col${m.atual ? ' atual' : ''}${a.melhorMes?.mes === m.mes ? ' melhor' : ''}`} title={`${nomeMes(m.mes, true)}: ${brl(m.total)}`}>
              <em>{m.total >= 1000 ? `${(m.total / 1000).toFixed(1).replace('.', ',')}k` : Math.round(m.total)}</em>
              <i style={{ height: `${Math.max(2, (m.total / maxMes) * 100)}%` }} />
              <span>{nomeMes(m.mes)}</span>
            </div>
          ))}
        </div>
        <div className="lv-tabela-wrap" style={{ marginTop: 16 }}>
          <table className="lv-tabela">
            <thead><tr><th>Mês</th><th className="dir">Faturamento</th><th className="dir">vs mês anterior</th><th className="dir esconde-cel">vs ano passado</th><th className="dir esconde-cel">Lucro</th><th className="dir esconde-cel">Vendas</th></tr></thead>
            <tbody>
              {[...a.meses].reverse().map((m) => (
                <tr key={m.mes}>
                  <td className="nome">{nomeMes(m.mes, true)}{m.atual && <span className="lv-selo" style={{ marginLeft: 8 }}>em andamento</span>}</td>
                  <td className="dir mono">{brl(m.total)}</td>
                  <td className="dir">{m.atual ? <span className="lv-var neutro">—</span> : <Var v={m.vsAnterior} />}</td>
                  <td className="dir esconde-cel">{m.atual ? <span className="lv-var neutro">—</span> : <Var v={m.vsAno} />}</td>
                  <td className="dir mono esconde-cel">{brl(m.lucro)}</td>
                  <td className="dir mono esconde-cel">{m.vendas}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <div className="lv-hist-duas">
        <section className="lv-card">
          <h2>Dias da semana</h2>
          <p className="lv-hist-sub">Média vendida em cada dia, nas últimas {a.semanas} semanas com venda.</p>
          {a.temDias ? (
            <ul className="lv-hist-dias">
              {a.dias.map((d) => (
                <li key={d.dia} className={a.melhorDia?.dia === d.dia ? 'melhor' : ''}>
                  <span>{DIAS[d.dia]}</span>
                  <b><i style={{ width: `${(d.media / maxDia) * 100}%` }} /></b>
                  <em className="mono">{brl(d.media)}</em>
                </li>
              ))}
            </ul>
          ) : <p className="lv-hist-sub">Ainda não tem uma semana fechada de vendas.</p>}
        </section>

        <section className="lv-card">
          <h2>Horários que mais vendem</h2>
          <p className="lv-hist-sub">Quantidade de vendas por dia e hora, nos últimos 6 meses. Quanto mais escuro, mais vendas.</p>
          {a.totalComHora > 0 ? (
            <>
              <div className="lv-hist-mapa" style={{ gridTemplateColumns: `38px repeat(${a.faixa.length}, 1fr)` }}>
                <span />
                {a.faixa.map((h) => <span key={h} className="h">{h % 2 === 0 ? `${h}h` : ''}</span>)}
                {a.grade.map((l) => (
                  <div key={l.dia} style={{ display: 'contents' }}>
                    <span className="d">{DIAS_CURTO[l.dia]}</span>
                    {l.horas.map((c) => (
                      <i key={c.hora} title={`${DIAS[l.dia]}, ${c.hora}h: ${c.vendas} ${c.vendas === 1 ? 'venda' : 'vendas'}`}
                        style={{ background: c.vendas ? `rgba(240,80,140,${0.12 + c.nivel * 0.88})` : undefined }} />
                    ))}
                  </div>
                ))}
              </div>
              {a.melhorCelula && <p className="lv-hist-sub" style={{ marginTop: 12 }}>Horário mais forte: <b>{DIAS[a.melhorCelula.dia].toLowerCase()}, às {a.melhorCelula.hora}h</b>.</p>}
            </>
          ) : <p className="lv-hist-sub">Aparece quando houver vendas feitas no Luvy (as importadas da planilha não têm hora).</p>}
        </section>
      </div>

      <section className="lv-card">
        <h2>Temporadas</h2>
        <p className="lv-hist-sub">Os 5 produtos que mais saem em cada época do ano, nos últimos 24 meses. <span className="lv-selo ok">em alta</span> = vende pelo menos 50% acima da média do próprio produto.</p>
        {a.temTemporada ? (
          <div className="lv-hist-temp">
            {a.trimestres.map((t) => (
              <div key={t.tri}>
                <h3>{TRIMESTRES[t.tri]}</h3>
                {t.top.length ? (
                  <ol>
                    {t.top.map((p) => (
                      <li key={p.nome}><span>{p.nome}</span><em className="mono">{p.qtd} un</em>{p.emAlta && <span className="lv-selo ok">em alta</span>}</li>
                    ))}
                  </ol>
                ) : <p className="lv-hist-sub">Sem vendas nessa época ainda.</p>}
              </div>
            ))}
          </div>
        ) : <p className="lv-hist-sub">Aparece conforme os meses forem passando, ou importando as vendas antigas.</p>}
      </section>
    </div>
  )
}
