import Link from 'next/link'
import { TelaRecibo } from '@/components/Recibo'

export default function PreviaRecibo() {
  return (
    <>
      <div className="lv-top"><div><h1>Recibo da venda #128</h1><p><Link href="/previa/vendas">← Vendas</Link> · dados de exemplo</p></div></div>
      <TelaRecibo r={{
        loja: { nome: 'Amor & Cia', cidade: 'Recife', uf: 'PE', whatsapp: '81900000000' }, numero: 128, criado_em: '2026-11-14T20:42:00Z', cancelada: false,
        itens: [{ nome: 'Sutiã de renda com bojo', quantidade: 2, preco_unit: 24.9 }, { nome: 'Pijama de cetim curto', quantidade: 1, preco_unit: 89.9 }],
        subtotal: 139.7, desconto: 9.7, total: 130, forma: 'Fiado', cliente: 'Cliente Exemplo', whatsapp: '11900000000',
        parcelas: [
          { id: 'a', numero: 0, de: 2, valor: 30, vence_em: '2026-11-14', pago_em: '2026-11-14T20:42:00Z', forma_paga: 'pix' },
          { id: 'b', numero: 1, de: 2, valor: 50, vence_em: '2026-12-14', pago_em: null, forma_paga: null },
          { id: 'c', numero: 2, de: 2, valor: 50, vence_em: '2027-01-14', pago_em: null, forma_paga: null },
        ],
      }} />
    </>
  )
}
