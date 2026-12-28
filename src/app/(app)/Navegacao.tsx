'use client'
import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import { useEffect, useMemo, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { FIADO_LIGADO } from '@/lib/constantes'
import { Icone } from '@/components/Icone'
import { Logotipo } from '@/components/Marca'

const PRINCIPAL = [
  { href: '/painel', nome: 'Hoje', icone: 'painel' },
  { href: '/vender', nome: 'Vender', icone: 'vender' },
  { href: '/produtos', nome: 'Produtos e estoque', icone: 'produtos' },
  { href: '/repor', nome: 'Estoque inteligente', icone: 'repor' },
  { href: '/caixa', nome: 'Caixa', icone: 'caixa' },
  { href: '/vendas', nome: 'Vendas', icone: 'vendas' },
  { href: '/fiado', nome: 'Fiado', icone: 'fiado' },
  { href: '/condicional', nome: 'Condicional', icone: 'condicional' },
  { href: '/calculadora', nome: 'Calculadora de preço', icone: 'calculadora' },
  { href: '/vitrine', nome: 'Vitrine online', icone: 'vitrine' },
  { href: '/pedidos', nome: 'Pedidos da vitrine', icone: 'pedidos' },
  { href: '/clientes', nome: 'Clientes', icone: 'clientes' },
  { href: '/equipe', nome: 'Equipe', icone: 'equipe' },
  { href: '/fornecedores', nome: 'Fornecedores', icone: 'fornecedores' },
  { href: '/atendente', nome: 'Atendente IA', icone: 'atendente' },
  { href: '/integracoes', nome: 'Integrações', icone: 'integracoes' },
]
const BAIXO = [
  { href: '/painel', nome: 'Hoje', icone: 'painel' },
  { href: '/vender', nome: 'Vender', icone: 'vender' },
  { href: '/produtos', nome: 'Produtos', icone: 'produtos' },
  { href: '/caixa', nome: 'Caixa', icone: 'caixa' },
  { href: '/conta', nome: 'Mais', icone: 'conta' },
]
const ACOES = [
  { href: '/vender', nome: 'Nova venda na loja', icone: 'vender', dica: 'balcão pdv vender caixa loja física' },
  { href: '/produtos/novo', nome: 'Cadastrar produto', icone: 'mais', dica: 'novo produto cadastro' },
  { href: '/produtos/importar', nome: 'Importar planilha', icone: 'importar', dica: 'excel csv planilha' },
  { href: '/caixa', nome: 'Abrir ou fechar o caixa', icone: 'caixa', dica: 'caixa troco gaveta' },
  { href: '/fiado', nome: 'Fiado: quem está devendo', icone: 'fiado', dica: 'fiado crediário parcela atraso devendo cobrar receber caderneta' },
  { href: '/condicional', nome: 'Condicional: o que está com clientes', icone: 'condicional', dica: 'condicional provar provador levou sacola maleta devolver volta' },
  { href: '/vendas', nome: 'Trocar ou devolver uma peça', icone: 'vendas', dica: 'troca devolução devolver trocar tamanho defeito' },
  { href: '/produtos/etiquetas', nome: 'Imprimir etiquetas', icone: 'etiqueta', dica: 'etiqueta código de barras preço imprimir impressora' },
  { href: '/calculadora', nome: 'Calcular um preço', icone: 'calculadora', dica: 'preço margem taxa' },
  { href: '/pedidos', nome: 'Ver pedidos da vitrine', icone: 'pedidos', dica: 'pedido site online cliente' },
  { href: '/vitrine', nome: 'Configurar minha vitrine', icone: 'vitrine', dica: 'site loja online pix entrega' },
  { href: '/repor', nome: 'O que repor', icone: 'repor', dica: 'acabando repor comprar fornecedor reposição' },
  { href: '/repor?v=parado', nome: 'Dinheiro parado / promoção', icone: 'repor', dica: 'parado encalhado promoção desconto' },
  { href: '/clientes', nome: 'Clientes', icone: 'clientes', dica: 'cliente recompra sumidas fiéis' },
  { href: '/equipe', nome: 'Equipe e comissões', icone: 'equipe', dica: 'vendedora funcionária funcionário comissão acesso senha equipe' },
  { href: '/fornecedores', nome: 'Fornecedores', icone: 'fornecedores', dica: 'fornecedor distribuidora atacado fabricante comprar' },
  { href: '/atendente', nome: 'Atendente IA e conversas', icone: 'atendente', dica: 'ia bot chat conversa robô' },
  { href: '/vendas/importar', nome: 'Importar vendas antigas', icone: 'importar', dica: 'histórico vendas antigas sistema anterior relatório' },
  { href: '/integracoes', nome: 'Integrações', icone: 'integracoes', dica: 'api integração maquininha pix mercado livre nuvemshop shopify nota fiscal conectar' },
  { href: '/vendas/historico', nome: 'Histórico e estatísticas de vendas', icone: 'vendas', dica: 'relatório faturamento lucro mês ano semana comparar crescimento dia horário temporada gráfico' },
  { href: '/ajuda', nome: 'Ajuda e tutoriais', icone: 'ajuda', dica: 'ajuda tutorial como fazer passo a passo video mercado pago conectar frete fotos' },
  { href: '/planos', nome: 'Planos e pagamento', icone: 'planos', dica: 'assinar plano pro' },
  { href: '/conta', nome: 'Minha conta', icone: 'conta', dica: 'loja dados sair senha' },
]

// na prévia (sem login) os links apontam para as telas de exemplo
const PREVIA: Record<string, string> = {
  '/painel': '/previa', '/vender': '/previa/vender', '/produtos': '/previa/produtos', '/caixa': '/previa/caixa', '/fiado': '/previa/fiado', '/condicional': '/previa/condicional', '/equipe': '/previa/equipe', '/produtos/etiquetas': '/previa/etiquetas',
  '/vendas': '/previa/vendas', '/vendas/historico': '/previa/vendas/historico', '/calculadora': '/previa/calculadora', '/planos': '/previa/planos',
  '/produtos/importar': '/previa/importar', '/vitrine': '/previa/vitrine', '/pedidos': '/previa/pedidos', '/repor': '/previa/repor', '/repor?v=parado': '/previa/repor?v=parado', '/clientes': '/previa/clientes', '/fornecedores': '/previa/fornecedores', '/vendas/importar': '/previa/importar-vendas', '/integracoes': '/previa/integracoes', '/ajuda': '/previa/ajuda','/atendente': '/previa/atendente', '/produtos/novo': '/previa/produtos', '/produtos?filtro=baixo': '/previa/produtos', '/conta': '/previa/planos',
}
// plano sem loja física (Revendedora): some o Caixa e, na barra do celular, entra Vendas no lugar
const BAIXO_SEM_CAIXA = BAIXO.map((i) => (i.href === '/caixa' ? { href: '/vendas', nome: 'Vendas', icone: 'vendas' } : i))
const visiveis = <T extends { href: string }>(l: T[], semCaixa?: boolean, previa?: boolean) =>
  l.filter((i) => ((i.href !== '/caixa' && i.href !== '/equipe') || !semCaixa) && (i.href !== '/fiado' || FIADO_LIGADO || previa))
const rota = (href: string, previa?: boolean) => (previa ? PREVIA[href] ?? '/previa' : href)
const ativo = (p: string, href: string) => (href === '/previa' ? p === href : p === href || p.startsWith(href + '/'))

// telas guardadas no navegador vencem em 5 min (staleTimes em next.config.ts); quando a pessoa volta a mexer
// no app depois de um tempo parado, recarrega as telas do menu no fundo para o próximo clique continuar instantâneo
const RENOVAR_MS = 4 * 60 * 1000
function useManterTelasProntas(previa?: boolean) {
  const router = useRouter()
  useEffect(() => {
    let ultimo = Date.now()
    const renovar = () => {
      if (document.visibilityState !== 'visible' || Date.now() - ultimo < RENOVAR_MS) return
      ultimo = Date.now()
      for (const i of [...visiveis(PRINCIPAL, false, previa), ...BAIXO, { href: '/ajuda' }, { href: '/planos' }]) router.prefetch(rota(i.href, previa))
    }
    const eventos = ['pointermove', 'keydown', 'touchstart', 'scroll', 'visibilitychange', 'focus'] as const
    eventos.forEach((e) => window.addEventListener(e, renovar, { passive: true }))
    return () => eventos.forEach((e) => window.removeEventListener(e, renovar))
  }, [router, previa])
}

export function Lateral({ loja, cidade, previa, semCaixa }: { loja: string; cidade: string; previa?: boolean; semCaixa?: boolean }) {
  const p = usePathname()
  useManterTelasProntas(previa)
  return (
    <aside className="lv-side">
      <Link href={rota('/painel', previa)} className="lv-brand" aria-label="LuvyMetrics, início"><Logotipo animar /></Link>
      <div className="lv-side-loja"><strong>{loja}</strong>{cidade}</div>
      <button type="button" className="lv-busca-abre" onClick={() => window.dispatchEvent(new Event('lv-comandos'))}>
        <Icone nome="buscar" />Buscar<kbd>Ctrl K</kbd>
      </button>
      <nav className="lv-nav" aria-label="Principal">
        {visiveis(PRINCIPAL, semCaixa, previa).map((i) => {
          const h = rota(i.href, previa)
          return <Link key={i.href} href={h} prefetch className={ativo(p, h) ? 'on' : ''}><Icone nome={i.icone} />{i.nome}</Link>
        })}
      </nav>
      <div className="lv-side-fim lv-nav">
        <Link href={rota('/ajuda', previa)} prefetch className={ativo(p, rota('/ajuda', previa)) ? 'on' : ''}><Icone nome="ajuda" />Ajuda e tutoriais</Link>
        <Link href={rota('/planos', previa)} prefetch className={ativo(p, rota('/planos', previa)) ? 'on' : ''}><Icone nome="planos" />Planos</Link>
        <Link href={rota('/conta', previa)} prefetch className={!previa && ativo(p, '/conta') ? 'on' : ''}><Icone nome="conta" />Minha conta</Link>
      </div>
      <Comandos previa={previa} semCaixa={semCaixa} />
    </aside>
  )
}

export function BarraInferior({ previa, semCaixa }: { previa?: boolean; semCaixa?: boolean }) {
  const p = usePathname()
  return (
    <nav className="lv-baixo" aria-label="Atalhos">
      {(semCaixa ? BAIXO_SEM_CAIXA : BAIXO).map((i) => {
        const h = rota(i.href, previa)
        return <Link key={i.href} href={h} prefetch className={ativo(p, h) ? 'on' : ''}><Icone nome={i.icone} />{i.nome}</Link>
      })}
    </nav>
  )
}

const norm = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase()

/** Paleta de comandos: Ctrl+K (ou Cmd+K) para buscar uma tela ou ação e ir direto. */
function Comandos({ previa, semCaixa }: { previa?: boolean; semCaixa?: boolean }) {
  const [aberto, setAberto] = useState(false)
  const [q, setQ] = useState('')
  const [sel, setSel] = useState(0)
  const router = useRouter()
  const input = useRef<HTMLInputElement>(null)

  useEffect(() => {
    const tecla = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); setAberto((a) => !a) }
      if (e.key === 'Escape') setAberto(false)
    }
    const abrir = () => setAberto(true)
    window.addEventListener('keydown', tecla)
    window.addEventListener('lv-comandos', abrir)
    return () => { window.removeEventListener('keydown', tecla); window.removeEventListener('lv-comandos', abrir) }
  }, [])
  useEffect(() => { if (aberto) { setQ(''); setSel(0); setTimeout(() => input.current?.focus(), 10) } }, [aberto])

  const lista = useMemo(() => {
    const t = norm(q.trim())
    const acoes = visiveis(semCaixa ? ACOES.map((a) => (a.href === '/vender' ? { ...a, nome: 'Registrar venda', dica: 'vender venda whatsapp instagram' } : a)) : ACOES, semCaixa, previa)
    const todos = [...acoes, ...visiveis(PRINCIPAL, semCaixa, previa).map((i) => ({ ...i, dica: '' }))]
    const unicos = todos.filter((x, i) => todos.findIndex((y) => y.nome === x.nome) === i)
    return t ? unicos.filter((x) => norm(`${x.nome} ${x.dica}`).includes(t)) : acoes
  }, [q, semCaixa])

  function ir(href: string) {
    setAberto(false)
    router.push(rota(href, previa))
  }

  if (!aberto) return null
  // portal: o menu lateral é "sticky" e prenderia a janela atrás do conteúdo
  return createPortal(
    <div className="lv lv-modal-fundo lv-cmd-fundo" onClick={() => setAberto(false)}>
      <div className="lv-cmd" role="dialog" aria-modal="true" aria-label="Buscar ou ir para" onClick={(e) => e.stopPropagation()}>
        <div className="lv-cmd-busca">
          <Icone nome="buscar" />
          <input
            ref={input}
            value={q}
            onChange={(e) => { setQ(e.target.value); setSel(0) }}
            onKeyDown={(e) => {
              if (e.key === 'ArrowDown') { e.preventDefault(); setSel((s) => Math.min(s + 1, lista.length - 1)) }
              if (e.key === 'ArrowUp') { e.preventDefault(); setSel((s) => Math.max(s - 1, 0)) }
              if (e.key === 'Enter' && lista[sel]) ir(lista[sel].href)
            }}
            placeholder="O que você quer fazer?"
            aria-label="Buscar"
          />
          <kbd>Esc</kbd>
        </div>
        <ul className="lv-cmd-lista" role="listbox">
          {lista.length === 0 && <li className="vazio">Nada encontrado para “{q}”.</li>}
          {lista.map((x, i) => (
            <li key={x.nome} role="option" aria-selected={i === sel}>
              <button type="button" className={i === sel ? 'on' : ''} onMouseEnter={() => setSel(i)} onClick={() => ir(x.href)}>
                <span className="ico"><Icone nome={x.icone} /></span>{x.nome}<span className="seta">↵</span>
              </button>
            </li>
          ))}
        </ul>
      </div>
    </div>,
    document.body,
  )
}
