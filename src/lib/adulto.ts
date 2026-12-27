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
const ADULTO = new RegExp(`(^|[^a-z0-9])((${TERMOS.join('|')})(?![a-z0-9])|18\\+|\\+18(?![0-9]))`)
const norm = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()

type Texto = string | null | undefined
export function vendeAdulto(loja: {
  nome: string; descricao?: Texto; sobre?: Texto
  produtos: { nome: string; categoria?: Texto; descricao?: Texto }[]
}): boolean {
  const tem = (...t: Texto[]) => t.some((x) => x && ADULTO.test(norm(x)))
  return tem(loja.nome, loja.descricao, loja.sobre) || loja.produtos.some((p) => tem(p.nome, p.categoria, p.descricao))
}
