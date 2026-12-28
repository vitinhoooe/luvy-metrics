'use client'
import { useLayoutEffect, useRef, useState } from 'react'
import { brl } from '@/lib/formato'
import { diaBr, nomeParcela } from '@/lib/fiado'
import { linkWhatsApp } from '@/lib/pedidos'
import { dataRecibo, reciboTexto, zapBonito, type DadosRecibo } from '@/lib/recibo'
import { Icone } from './Icone'
import { AreaImpressao, useGuardado } from './Imprimir'

const PAPEIS = [
  { id: '80', nome: 'Mini impressora 80 mm' },
  { id: '58', nome: 'Mini impressora 58 mm' },
  { id: 'a4', nome: 'Folha A4' },
] as const
const IDS = PAPEIS.map((p) => p.id)

function Papel({ r }: { r: DadosRecibo }) {
  return (
    <>
      <header>
        <strong>{r.loja.nome}</strong>
        <span>{r.loja.cidade} - {r.loja.uf}</span>
        {r.loja.whatsapp && <span>WhatsApp {zapBonito(r.loja.whatsapp)}</span>}
      </header>
      <section>
        <div><span>Venda #{r.numero}</span><span>{dataRecibo(r.criado_em)}</span></div>
        {r.cliente && <div><span>Cliente: {r.cliente}</span></div>}
        {r.cancelada && <div><strong>VENDA CANCELADA</strong></div>}
      </section>
      <section>
        {r.itens.map((i, n) => (
          <div key={n} className="item"><span>{i.nome}<small>{i.quantidade} x {brl(i.preco_unit)}</small></span><span>{brl(i.quantidade * i.preco_unit)}</span></div>
        ))}
      </section>
      <section>
        {r.desconto > 0 && <><div><span>Subtotal</span><span>{brl(r.subtotal)}</span></div><div><span>Desconto</span><span>- {brl(r.desconto)}</span></div></>}
        {!!r.credito && <div><span>Crédito da troca</span><span>- {brl(r.credito)}</span></div>}
        <div className="total"><strong>{r.total < 0 ? 'Devolvido' : 'Total'}</strong><strong>{brl(Math.abs(r.total))}</strong></div>
        <div><span>Pagamento</span><span>{r.forma}</span></div>
      </section>
      {r.parcelas.length > 0 && (
        <section>
          {r.parcelas.map((p) => <div key={p.id}><span>{nomeParcela(p)}<small>{p.pago_em ? 'paga' : `vence ${diaBr(p.vence_em)}`}</small></span><span>{brl(p.valor)}</span></div>)}
        </section>
      )}
      <footer>Obrigada pela compra!<br />Recibo sem valor fiscal</footer>
    </>
  )
}

export function TelaRecibo({ r }: { r: DadosRecibo }) {
  const [papel, setPapel] = useGuardado('lv-recibo-papel', '80', IDS)
  const ref = useRef<HTMLDivElement>(null)
  const [alturaMm, setAltura] = useState(150)
  // bobina: a página fica do tamanho do recibo, para não sobrar papel em branco
  useLayoutEffect(() => { if (ref.current) setAltura(Math.ceil(ref.current.offsetHeight * 25.4 / 96) + 6) }, [papel, r])
  const pagina = papel === 'a4' ? 'size:A4;margin:15mm' : `size:${papel}mm ${alturaMm}mm;margin:0`
  const texto = reciboTexto(r)

  return (
    <div className="lv-grid c2" style={{ alignItems: 'start' }}>
      <div className="lv-card">
        <h2>Papel</h2>
        <div className="lv-chips" role="radiogroup" aria-label="Papel" style={{ marginBottom: 16 }}>
          {PAPEIS.map((p) => <button key={p.id} type="button" role="radio" aria-checked={papel === p.id} className={`lv-chip${papel === p.id ? ' on' : ''}`} onClick={() => setPapel(p.id)}>{p.nome}</button>)}
        </div>
        <div className="lv-acoes">
          <button type="button" className="lv-btn" onClick={() => window.print()}><Icone nome="imprimir" />Imprimir recibo</button>
          <a className="lv-btn lv-btn-zap" target="_blank" rel="noopener noreferrer" href={r.whatsapp ? linkWhatsApp(r.whatsapp, texto) : `https://wa.me/?text=${encodeURIComponent(texto)}`}>Mandar no WhatsApp</a>
        </div>
        <p style={{ color: 'var(--dim)', fontSize: 13, marginTop: 14 }}>Na janela de impressão, escolha a sua impressora. Se sair pequeno ou cortado na mini impressora, deixe Margens em “Nenhuma” e Escala em 100. Este recibo não substitui a nota fiscal.</p>
      </div>
      <div className="lv-papel-fundo"><div ref={ref} className={`lv-recibo p${papel}`}><Papel r={r} /></div></div>
      <AreaImpressao pagina={pagina}><div className={`lv-recibo p${papel}`}><Papel r={r} /></div></AreaImpressao>
    </div>
  )
}
