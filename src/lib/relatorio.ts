// Histórico de vendas: transforma o que vem de relatorio_vendas() (supabase/relatorio.sql)
// no que a tela mostra. Só conta, compara e ordena: nenhuma previsão, nenhum número inventado.

export type Relatorio = {
  agora: string
  primeira: string | null
  resumo: Record<'hoje' | 'semana' | 'mes' | 'ano', { total: number; lucro: number; vendas: number; anterior: number }>
  meses: { mes: string; total: number; lucro: number; vendas: number }[]
  semana: { semanas: number; dias: { dia: number; total: number; vendas: number }[] }
  horas: { dia: number; hora: number; total: number; vendas: number }[]
  temporadas: { tri: number; nome: string; qtd: number; total: number }[]
}

export const DIAS = ['', 'Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado', 'Domingo']
export const DIAS_CURTO = ['', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb', 'Dom']
export const TRIMESTRES = ['', 'Jan a Mar', 'Abr a Jun', 'Jul a Set', 'Out a Dez']
const MESES = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez']

export const nomeMes = (ym: string, ano = false) => {
  const [a, m] = ym.split('-')
  return `${MESES[Number(m) - 1]}${ano ? `/${a.slice(2)}` : ''}`
}
/** Variação em %, ou null quando não há base para comparar. */
export const variacao = (atual: number, antes: number) => (antes > 0 ? ((atual - antes) / antes) * 100 : null)

const n = (v: unknown) => Number(v ?? 0)

export function analisar(r: Relatorio) {
  const resumo = (['hoje', 'semana', 'mes', 'ano'] as const).map((id) => {
    const x = r.resumo?.[id] ?? { total: 0, lucro: 0, vendas: 0, anterior: 0 }
    return { id, total: n(x.total), lucro: n(x.lucro), vendas: n(x.vendas), anterior: n(x.anterior), variacao: variacao(n(x.total), n(x.anterior)) }
  })

  // mês a mês: últimos 12 no gráfico, com comparação ao mês anterior e ao mesmo mês do ano passado
  const todos = (r.meses ?? []).map((m) => ({ ...m, total: n(m.total), lucro: n(m.lucro), vendas: n(m.vendas) }))
  const meses = todos.slice(-12).map((m, i) => {
    const idx = todos.length - 12 + i
    const ant = todos[idx - 1], anoPassado = todos[idx - 12]
    return { ...m, vsAnterior: ant ? variacao(m.total, ant.total) : null, vsAno: anoPassado ? variacao(m.total, anoPassado.total) : null, atual: idx === todos.length - 1 }
  })
  const fechados = meses.filter((m) => !m.atual && m.total > 0)
  const melhorMes = fechados.reduce<(typeof meses)[number] | null>((a, m) => (!a || m.total > a.total ? m : a), null)
  const doze = todos.slice(-12).reduce((s, m) => s + m.total, 0)
  const dozeAntes = todos.slice(-24, -12).reduce((s, m) => s + m.total, 0)

  // dias da semana: média por semana (só semanas com venda contam)
  const semanas = Math.max(1, n(r.semana?.semanas))
  const dias = [1, 2, 3, 4, 5, 6, 7].map((d) => {
    const x = r.semana?.dias?.find((y) => n(y.dia) === d)
    return { dia: d, media: x ? n(x.total) / semanas : 0, vendas: x ? n(x.vendas) : 0 }
  })
  const temDias = dias.some((d) => d.media > 0)
  const melhorDia = temDias ? dias.reduce((a, d) => (d.media > a.media ? d : a)) : null
  const piorDia = temDias ? dias.filter((d) => d.media > 0).reduce((a, d) => (d.media < a.media ? d : a)) : null

  // horários: grade dia × hora pela quantidade de vendas
  const horas = (r.horas ?? []).map((h) => ({ dia: n(h.dia), hora: n(h.hora), total: n(h.total), vendas: n(h.vendas) }))
  const comHora = horas.filter((h) => h.vendas > 0)
  const h0 = comHora.length ? Math.min(...comHora.map((h) => h.hora)) : 9
  const h1 = comHora.length ? Math.max(...comHora.map((h) => h.hora)) : 20
  const faixa = Array.from({ length: Math.max(1, h1 - h0 + 1) }, (_, i) => h0 + i)
  const maxCelula = Math.max(1, ...horas.map((h) => h.vendas))
  const grade = [1, 2, 3, 4, 5, 6, 7].map((d) => ({
    dia: d,
    horas: faixa.map((h) => { const c = horas.find((x) => x.dia === d && x.hora === h); return { hora: h, vendas: c?.vendas ?? 0, total: c?.total ?? 0, nivel: c ? c.vendas / maxCelula : 0 } }),
  }))
  const porHora = faixa.map((h) => ({ hora: h, vendas: horas.filter((x) => x.hora === h).reduce((s, x) => s + x.vendas, 0) }))
  // melhor janela de 2 horas seguidas
  let pico: { de: number; ate: number; vendas: number } | null = null
  for (let i = 0; i < porHora.length; i++) {
    const v = porHora[i].vendas + (porHora[i + 1]?.vendas ?? 0)
    if (v > 0 && (!pico || v > pico.vendas)) pico = { de: porHora[i].hora, ate: porHora[i].hora + 2, vendas: v }
  }
  const totalComHora = porHora.reduce((s, h) => s + h.vendas, 0)
  const melhorCelula = comHora.reduce<(typeof horas)[number] | null>((a, h) => (!a || h.vendas > a.vendas ? h : a), null)

  // temporadas: top 5 por trimestre e o que vende bem acima da média do produto naquela época
  const temp = (r.temporadas ?? []).map((t) => ({ tri: n(t.tri), nome: t.nome, qtd: n(t.qtd), total: n(t.total) }))
  const porProduto = new Map<string, number>()
  temp.forEach((t) => porProduto.set(t.nome, (porProduto.get(t.nome) ?? 0) + t.qtd))
  const trimestres = [1, 2, 3, 4].map((tri) => {
    const itens = temp.filter((t) => t.tri === tri).sort((a, b) => b.qtd - a.qtd)
    const top = itens.slice(0, 5).map((t) => {
      const media = (porProduto.get(t.nome) ?? 0) / 4
      const indice = media > 0 ? t.qtd / media : 0
      return { ...t, emAlta: indice >= 1.5 && t.qtd >= 5, indice }
    })
    return { tri, top, total: itens.reduce((s, t) => s + t.total, 0) }
  })
  const temTemporada = trimestres.some((t) => t.top.length)

  return { resumo, meses, melhorMes, doze, dozeAntes, dias, melhorDia, piorDia, temDias, semanas, grade, faixa, pico, totalComHora, melhorCelula, trimestres, temTemporada, primeira: r.primeira }
}

export type Analise = ReturnType<typeof analisar>

// ---------------------------------------------------------------------------------------------
// Dados de EXEMPLO para a prévia (sem login). Gerados com sazonalidade plausível e sempre
// rotulados na tela como exemplo. Não representam nenhuma loja real.
// ---------------------------------------------------------------------------------------------
export function relatorioExemplo(hoje = new Date('2026-11-26T15:00:00-03:00')): Relatorio {
  let s = 7
  const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647)
  const peso = [1, 1.25, 0.9, 0.95, 0.95, 1.05, 1.1, 1.05, 0.95, 1, 1.05, 1.45] // jan..dez (fev carnaval, jun namorados, dez festas)
  const meses: Relatorio['meses'] = []
  const ano = hoje.getFullYear(), mes = hoje.getMonth()
  for (let i = 23; i >= 0; i--) {
    const d = new Date(ano, mes - i, 1)
    const cresc = 1 + (23 - i) * 0.012
    let total = 7800 * peso[d.getMonth()] * cresc * (0.92 + rnd() * 0.16)
    if (i === 0) total *= 26 / 30
    total = Math.round(total * 100) / 100
    meses.push({ mes: `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`, total, lucro: Math.round(total * 0.51 * 100) / 100, vendas: Math.round(total / 84) })
  }
  const pesoDia = [0, 0.8, 0.85, 0.95, 1.05, 1.35, 1.7, 0.55]
  const somaDia = pesoDia.reduce((a, b) => a + b, 0)
  const semanal = 8400 / 4.33
  const dias = [1, 2, 3, 4, 5, 6, 7].map((d) => ({ dia: d, total: Math.round(semanal * (pesoDia[d] / somaDia) * 48), vendas: Math.round((semanal * (pesoDia[d] / somaDia) * 48) / 84) }))
  const horas: Relatorio['horas'] = []
  const pesoHora: Record<number, number> = { 9: 0.3, 10: 0.6, 11: 0.8, 12: 0.7, 13: 0.6, 14: 0.8, 15: 0.9, 16: 1, 17: 1.3, 18: 1.5, 19: 1.2, 20: 0.7, 21: 0.4 }
  for (let d = 1; d <= 7; d++) for (const [h, p] of Object.entries(pesoHora)) {
    if (d === 7 && (Number(h) < 10 || Number(h) > 18)) continue
    const v = Math.round(p * pesoDia[d] * 9 * (0.75 + rnd() * 0.5))
    if (v > 0) horas.push({ dia: d, hora: Number(h), vendas: v, total: v * 84 })
  }
  const prod: [string, number[]][] = [
    ['Gel beijável morango 30ml', [62, 58, 60, 66]],
    ['Lubrificante à base d’água 60g', [55, 52, 54, 57]],
    ['Preservativo texturizado c/3', [70, 48, 45, 58]],
    ['Kit fantasia enfermeira', [34, 9, 7, 12]],
    ['Body de renda preto', [18, 31, 14, 39]],
    ['Vibrador bullet recarregável', [21, 33, 22, 30]],
    ['Óleo de massagem ylang-ylang', [16, 29, 25, 19]],
    ['Jogo de dados eróticos', [12, 26, 11, 15]],
  ]
  const temporadas = prod.flatMap(([nome, q]) => q.map((qtd, i) => ({ tri: i + 1, nome, qtd, total: qtd * 40 })))
  const m = meses.at(-1)!.total, mAnt = meses.at(-2)!.total * 26 / 30
  const anoAtual = meses.filter((x) => x.mes.startsWith(String(ano))).reduce((a, x) => a + x.total, 0)
  const anoAnt = meses.filter((x) => x.mes.startsWith(String(ano - 1))).slice(0, mes + 1).reduce((a, x) => a + x.total, 0) * 0.97
  return {
    agora: hoje.toISOString(), primeira: meses[0].mes + '-03',
    resumo: {
      hoje: { total: 412.6, lucro: 214.3, vendas: 5, anterior: 365.2 },
      semana: { total: 1688.4, lucro: 862.1, vendas: 21, anterior: 1802.9 },
      mes: { total: m, lucro: m * 0.51, vendas: Math.round(m / 84), anterior: mAnt },
      ano: { total: anoAtual, lucro: anoAtual * 0.51, vendas: Math.round(anoAtual / 84), anterior: anoAnt },
    },
    meses, semana: { semanas: 48, dias }, horas, temporadas,
  }
}
