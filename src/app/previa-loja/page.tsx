// PRÉVIA da vitrine pública (só em desenvolvimento): dados de exemplo, nada é gravado.
// As fotos são ilustrações de exemplo (public/exemplo), marcadas como tal.
import { previaLiberada } from '@/lib/previa'
import { notFound } from 'next/navigation'
import { Vitrine } from '../loja/Vitrine'
import { CORES, type CorVitrine, type LojaVitrine } from '../loja/tipos'
import { PRODUTOS_EXEMPLO } from '../previa/exemplo'
import '../loja/vitrine.css'

const EXTRAS: Record<string, { fotos?: string[]; descricao?: string; destaque?: boolean; palavras?: string }> = {
  '1': { fotos: ['/exemplo/lingerie-top.webp'], destaque: true, palavras: 'soutien, noiva, presente, branco', descricao: 'Sutiã de renda com bojo, alças reguláveis.\nTamanhos P ao GG.' },
  '3': { fotos: ['/exemplo/lingerie-pijama.webp'], destaque: true, descricao: 'Pijama de cetim curto, short e blusinha. Leve e fresquinho.' },
  '4': { fotos: ['/exemplo/lingerie-bodies.webp'], descricao: 'Body de renda, fecho de colchete. Tamanhos P ao G.' },
  '6': { fotos: ['/exemplo/lingerie-camisola.webp'], descricao: 'Camisola de microfibra, toque macio. Tamanho único.' },
}

export default async function PreviaLoja({ searchParams }: { searchParams: Promise<{ cor?: string; capa?: string; adulto?: string }> }) {
  if (!previaLiberada()) notFound()
  const { cor, capa, adulto } = await searchParams
  const loja: LojaVitrine = {
    fechada: false, nome: 'Amor & Cia', slug: 'previa', cidade: 'Recife', uf: 'PE',
    cor: (Object.keys(CORES).includes(cor ?? '') ? cor : 'rosa') as CorVitrine,
    descricao: 'Moda íntima e pijamas, com carinho.', whatsapp: '81999999999', pix: true, mercadopago: true,
    instagram: 'amorecia.recife', horario: 'Seg a sáb, 9h às 19h', sobre: 'Loja de moda íntima em Recife desde 2019. Atendimento acolhedor e entrega discreta.',
    logo: '/exemplo/logo.webp',
    capa: capa === '1' ? '/exemplo/lingerie-arara.webp' : null,
    atendente: { ativo: true, nome: 'Lia' },
    entrega: {
      retirada: true, endereco_retirada: 'Rua do Exemplo, 100 - Boa Vista', prazo_retirada: 'Pronto em 2 horas',
      local: true, local_taxa: 10, prazo_local: 'No mesmo dia',
      combinar: false,
      brasil: true, gratis_acima: 199,
      regioes: { NE: { valor: 15, prazo: '3 a 6 dias úteis' }, SE: { valor: 22, prazo: '5 a 8 dias úteis' }, S: { valor: 26, prazo: '6 a 9 dias úteis' }, CO: { valor: 24, prazo: '6 a 9 dias úteis' }, N: { valor: 30, prazo: '8 a 12 dias úteis' } },
    },
    produtos: PRODUTOS_EXEMPLO.map((p) => {
      const x = EXTRAS[p.id] ?? {}
      return {
        id: p.id, nome: p.nome, categoria: p.categoria,
        preco: ['6', '8'].includes(p.id) ? Math.round(p.preco * 0.85 * 10) / 10 - 0.01 : p.preco,
        preco_de: ['6', '8'].includes(p.id) ? p.preco : null,
        disponivel: Math.min(p.quantidade, 20), foto: x.fotos?.[0] ?? null, fotos: x.fotos ?? [], descricao: x.descricao ?? null, palavras: x.palavras ?? null, destaque: !!x.destaque,
      }
    }).sort((a, b) => Number(b.destaque) - Number(a.destaque)),
  }
  // ?adulto=1 mostra como fica o aviso de 18 anos
  if (adulto === '1') loja.produtos.push({ id: 'adulto', nome: 'Lubrificante à base d’água', categoria: 'Cosméticos', preco: 29.9, disponivel: 5, foto: null })
  return <Vitrine loja={loja} simular />
}
