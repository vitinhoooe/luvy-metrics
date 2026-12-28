import { norm } from './busca'

// Decide se o catálogo precisa do aviso de 18 anos, pelo que a loja publicou.
// Na dúvida entre avisar e não avisar, um termo daqui já basta para avisar.
// "sensual", "fantasia" e "prótese" sozinhos ficam de fora: são comuns em lingerie e sutiã pós-cirúrgico.
const TERMOS = [
  'vibrador(es)?', 'vibro', 'bullets?', 'sugador(es)?', 'estimulador(es)?', 'masturbador(es)?', 'dildos?', 'consolos?',
  'penis', 'penian[oa]s?', 'protese (peniana|realistica)', 'vagina(l|is)?', 'clitoris', 'clitoriano', 'pont[oa] g', 'pompoar(ismo)?',
  'plugs?', 'ana(l|is)', 'bdsm', 'sado', 'algemas?', 'chicotes?', 'lubrificantes?', 'preservativos?', 'camisinhas?',
  'beijave(l|is)', 'comestive(l|is)', 'excitantes?', 'retardantes?', 'afrodisiac[oa]s?', 'libido', 'orgasmos?',
  'erotic[oa]s?', 'cosmeticos? sensua(l|is)', 'ge(l|is) sensua(l|is)', 'sex ?shop', 'sex ?toys?', 'produtos? adultos?', 'para adultos', 'bem-estar intimo',
]

// palavras comuns em outros ramos: pulseira algema, brinco plug, batom bullet, sugador de cravos, sérum retardante
const COMUNS = ['bullets?', 'sugador(es)?', 'estimulador(es)?', 'plugs?', 'algemas?', 'chicotes?', 'retardantes?']
const regra = (t: string[]) => new RegExp(`(^|[^a-z0-9])((${t.join('|')})(?![a-z0-9])|18\\+|\\+18(?![0-9]))`)
const ADULTO = regra(TERMOS)
const ADULTO_OUTROS = regra(TERMOS.filter((t) => !COMUNS.includes(t)))

type Texto = string | null | undefined
export function vendeAdulto(loja: {
  nome: string; descricao?: Texto; sobre?: Texto; ramo?: string
  produtos: { nome: string; categoria?: Texto; descricao?: Texto; palavras?: Texto }[]
}): boolean {
  const re = loja.ramo && ['semijoias', 'maquiagem', 'moda'].includes(loja.ramo) ? ADULTO_OUTROS : ADULTO
  const tem = (...t: Texto[]) => t.some((x) => x && re.test(norm(x)))
  return tem(loja.nome, loja.descricao, loja.sobre) || loja.produtos.some((p) => tem(p.nome, p.categoria, p.descricao, p.palavras))
}
