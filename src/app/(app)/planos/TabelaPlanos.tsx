import { PLANOS, type Assinatura, type Plano } from '@/lib/planos'

const ITENS: Record<Plano, { sim: string[]; nao: string[] }> = {
  revendedora: {
    sim: ['Vitrine com seu link para mandar no WhatsApp e na bio', 'Pix e cartão pelo Mercado Pago, pedido confirmado sozinho', 'Estoque de até 200 produtos', 'Clientes: quem compra mais e quantas vezes', 'Registro das vendas do WhatsApp e do Instagram', 'Preço e lucro de cada peça'],
    nao: ['Caixa e venda de loja física', 'Atendente IA 24h', 'Mais de 200 produtos'],
  },
  starter: {
    sim: ['Produtos e estoque sem limite', 'Importação de planilha com IA', 'PDV da loja e caixa do dia', 'Acesso para a vendedora, com comissão', 'Preço certo por canal', 'Lucro real de cada venda'],
    nao: ['Site próprio', 'Atendente IA 24h'],
  },
  pro: {
    sim: ['Tudo do Starter', 'Site próprio com logo, fotos e frete para todo o Brasil', 'Pix e cartão pelo Mercado Pago, pedido confirmado sozinho', 'Atendente IA 24h (até 500 conversas por mês)', 'Estoque inteligente', 'Clientes e fornecedores'],
    nao: [],
  },
  business: {
    sim: ['Tudo do Pro, por 1 ano','Cobrado 1 vez por ano (2 meses grátis), com renovação automática'],
    nao: [],
  },
}

// preço ÷ 30 dias (mensal) ou ÷ 365 (anual), arredondado ao centavo
const POR_DIA: Record<Plano, string> = { revendedora: 'R$ 2,23', starter: 'R$ 3,23', pro: 'R$ 6,57', business: 'R$ 5,40' }

export function TabelaPlanos({ assinatura, loja, wpp, stripe }: { assinatura: Assinatura; loja: string; wpp?: string; stripe?: Partial<Record<Plano, string | null>> }) {
  const temStripe = !!(stripe?.revendedora || stripe?.starter || stripe?.pro || stripe?.business)
  const ativo = assinatura.status === 'ativo' || assinatura.status === 'atrasado'
  return (
    <>
      <div className="lv-planos">
        {(['revendedora', 'starter', 'pro', 'business'] as Plano[]).map((id) => {
          const p = PLANOS[id]
          const atual = ativo && assinatura.plano === id
          const msg = encodeURIComponent(`Olá! Quero assinar o plano ${p.nome} do LuvyMetrics para a loja ${loja}.`)
          return (
            <div key={id} className={`lv-plano${id === 'pro' ? ' destaque' : ''}`}>
              <h3>{p.nome} {id === 'pro' && <span className="lv-selo escuro">Preço de lançamento</span>}</h3>
              {id === 'pro' && <small style={{ opacity: .7, marginBottom: -10 }}>Preço de lançamento · depois R$ 297</small>}
              <div className="preco">R$ {p.preco}<small> {p.periodo}</small></div>
              <small style={{ fontWeight: 600, marginTop: -6 }}>Dá {POR_DIA[id]} por dia</small>
              {p.nota && <small style={{ opacity: .7, marginTop: -8 }}>{p.nota}</small>}
              <ul>
                {ITENS[id].sim.map((i) => <li key={i}>{i}</li>)}
                {ITENS[id].nao.map((i) => <li key={i} className="nao">{i}</li>)}
              </ul>
              {atual ? (
                <span className="lv-btn sec" aria-disabled>Seu plano atual</span>
              ) : stripe?.[id] ? (
                <a className="lv-btn" href={stripe[id]!}>Assinar {p.nome}</a>
              ) : wpp ? (
                <a className="lv-btn" href={`https://wa.me/${wpp}?text=${msg}`} target="_blank" rel="noopener noreferrer">Assinar {p.nome}</a>
              ) : (
                <span className="lv-btn sec" aria-disabled>Assinatura com a nossa equipe</span>
              )}
            </div>
          )
        })}
      </div>
      <p style={{ color: 'var(--dim)', fontSize: 13, marginTop: 14 }}>
        {temStripe
          ? 'Pagamento seguro pela Stripe, com cartão. O plano libera na hora, sem perder nada do que você já cadastrou. Sem fidelidade no mensal: cancele quando quiser.'
          : 'A assinatura é feita com a nossa equipe pelo WhatsApp: você escolhe o plano e paga por Pix. Sem fidelidade no mensal.'}
      </p>
    </>
  )
}
