// Ramo da loja: um software só; categorias, exemplos e textos da vitrine e da atendente seguem o ramo.
// Os mesmos ids estão no check de lojas.ramo (supabase/ramo.sql).
export type Ramo = 'intima' | 'semijoias' | 'maquiagem' | 'moda' | 'outro'

type DadosRamo = {
  nome: string
  categorias: string[]
  /** completa "uma loja ..." na atendente */
  loja: string
  /** começo da frase do rodapé da vitrine: "<sobre> em Recife · PE" */
  sobre: string
  sugestoes: string[]
  ex: { descricao: string; palavras: string; frase: string; sobreLoja: string; produtos: string[] }
}

export const RAMOS: Record<Ramo, DadosRamo> = {
  intima: {
    nome: 'Moda íntima',
    categorias: ['Sutiãs', 'Calcinhas', 'Conjuntos', 'Bodies', 'Camisolas e pijamas', 'Robes', 'Meias', 'Modeladores', 'Plus size', 'Cuecas', 'Moda praia', 'Moda fitness', 'Fantasias', 'Cosméticos', 'Acessórios', 'Kits e presentes'],
    loja: 'de moda íntima',
    sobre: 'Moda íntima',
    sugestoes: ['Quero ajuda para dar um presente', 'Quais tamanhos vocês têm?', 'Como funciona a entrega?'],
    ex: {
      descricao: 'Ex.: Sutiã de renda com bojo removível, veste do P ao GG. Alça regulável. Lavar à mão.',
      palavras: 'Ex.: soutien, presente, noiva, sem costura, preto',
      frase: 'Ex.: Moda íntima e pijamas, com carinho.',
      sobreLoja: 'Ex.: Loja de lingerie em Recife desde 2019. Atendimento acolhedor e entrega discreta.',
      produtos: ['Sutiã de renda', 'Calcinha fio duplo', 'Pijama de cetim', 'Body de renda'],
    },
  },
  semijoias: {
    nome: 'Semijoias e acessórios',
    categorias: ['Brincos', 'Colares', 'Pulseiras', 'Anéis', 'Tornozeleiras', 'Conjuntos', 'Piercings', 'Relógios', 'Bolsas', 'Óculos', 'Cabelo', 'Kits e presentes'],
    loja: 'de semijoias e acessórios',
    sobre: 'Semijoias e acessórios',
    sugestoes: ['Quero ajuda para dar um presente', 'Quais brincos vocês têm?', 'Como funciona a entrega?'],
    ex: {
      descricao: 'Ex.: Colar com pingente ponto de luz, 45 cm com extensor. Conte o banho, o tamanho e os cuidados.',
      palavras: 'Ex.: gargantilha, presente, dourado, festa',
      frase: 'Ex.: Semijoias para todo dia e para presentear.',
      sobreLoja: 'Ex.: Loja de semijoias em Recife desde 2019. Peças novas toda semana.',
      produtos: ['Brinco argola', 'Colar ponto de luz', 'Pulseira de elos', 'Anel solitário'],
    },
  },
  maquiagem: {
    nome: 'Maquiagem e cosméticos',
    categorias: ['Rosto', 'Olhos', 'Boca', 'Pele', 'Cabelo', 'Perfumes', 'Corpo e banho', 'Unhas', 'Pincéis e acessórios', 'Kits e presentes'],
    loja: 'de maquiagem e cosméticos',
    sobre: 'Maquiagem e cosméticos',
    sugestoes: ['Quero ajuda para dar um presente', 'Quais batons vocês têm?', 'Como funciona a entrega?'],
    ex: {
      descricao: 'Ex.: Batom matte, cor rosa queimado, 3,5 g. Conte a cor, o tamanho e como usar.',
      palavras: 'Ex.: nude, presente, matte, pele oleosa',
      frase: 'Ex.: Maquiagem e cuidados para o seu dia.',
      sobreLoja: 'Ex.: Loja de maquiagem em Recife desde 2019. Ajudamos você a escolher a cor.',
      produtos: ['Batom matte', 'Base líquida', 'Paleta de sombras', 'Máscara de cílios'],
    },
  },
  moda: {
    nome: 'Moda feminina',
    categorias: ['Blusas', 'Vestidos', 'Calças', 'Saias', 'Shorts', 'Conjuntos', 'Casacos', 'Moda fitness', 'Moda praia', 'Plus size', 'Calçados', 'Acessórios', 'Kits e presentes'],
    loja: 'de moda feminina',
    sobre: 'Moda feminina',
    sugestoes: ['Quero ajuda para dar um presente', 'Quais tamanhos vocês têm?', 'Como funciona a entrega?'],
    ex: {
      descricao: 'Ex.: Vestido midi de viscose, veste do P ao GG. Conte o tecido, as medidas e os cuidados.',
      palavras: 'Ex.: festa, trabalho, midi, verão',
      frase: 'Ex.: Moda feminina para todos os dias.',
      sobreLoja: 'Ex.: Loja de moda feminina em Recife desde 2019. Novidades toda semana.',
      produtos: ['Vestido midi', 'Blusa de alça', 'Calça pantalona', 'Saia longa'],
    },
  },
  outro: {
    nome: 'Outro',
    categorias: ['Novidades', 'Mais vendidos', 'Promoções', 'Acessórios', 'Kits e presentes'],
    loja: 'com produtos variados',
    sobre: 'Loja',
    sugestoes: ['Quero ajuda para dar um presente', 'O que vocês têm de novidade?', 'Como funciona a entrega?'],
    ex: {
      descricao: 'Ex.: Conte para que serve, o tamanho e os cuidados.',
      palavras: 'Ex.: presente, novidade, azul',
      frase: 'Ex.: Escolhidos com carinho para você.',
      sobreLoja: 'Ex.: Loja em Recife desde 2019. Atendimento de perto.',
      produtos: ['Produto 1', 'Produto 2', 'Produto 3', 'Produto 4'],
    },
  },
}

export const LISTA_RAMOS = Object.keys(RAMOS) as Ramo[]
/** Qualquer valor desconhecido (ou loja antiga sem ramo) vira moda íntima. */
export const lerRamo = (v: unknown): Ramo => (LISTA_RAMOS.includes(v as Ramo) ? (v as Ramo) : 'intima')

/** A página do nicho (/semijoias, /maquiagem) guarda o ramo aqui, para o cadastro já vir marcado. */
export const COOKIE_RAMO = 'luvy-ramo'
