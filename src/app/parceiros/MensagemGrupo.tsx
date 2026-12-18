'use client'

import { useState } from 'react'

// mesma mensagem que a Torre manda pela IA quando a parceira aceita (torre-luvy/parceiros.js, copiaGrupo)
const MSG = `Meninas, novidade pra vocês! 💕

Fechamos uma parceria: [nome da sua loja] + LuvyMetrics, um software feito pra quem revende moda íntima. Com ele vocês:

✨ Montam o catálogo em link: a cliente vê foto, preço e tamanho, sem vocês mandarem 30 fotos
💸 Recebem no Pix direto na conta de vocês, pelo Mercado Pago, sem comissão nenhuma sobre as vendas
📦 Veem o que vendeu e o que acabou, pra repor com a gente na hora certa
📒 Ficam com a lista das clientes e sabem quem compra mais

São 7 dias grátis, sem cartão. Depois, R$ 67 por mês, sem fidelidade. E quem não quiser montar o catálogo sozinha pode mandar as fotos com preço que eles montam de graça.

Cria a sua conta pelo nosso link ([nome da sua loja]), assim eles sabem que vocês vieram pela gente:
👉 [seu link de parceira]

Qualquer dúvida, me chama! 💕`

export default function MensagemGrupo() {
  const [ok, setOk] = useState(false)
  const copiar = async () => {
    try { await navigator.clipboard.writeText(MSG); setOk(true); setTimeout(() => setOk(false), 2500) } catch {}
  }
  return (
    <div className="pc-msg">
      <div className="pc-msg-zap"><pre>{MSG}</pre></div>
      <div className="pc-msg-lado">
        <p>Quando você topar, a gente te manda essa mensagem no WhatsApp <b>já com o nome da sua loja e o seu link</b>. É só copiar e colar no grupo das revendedoras.</p>
        <button type="button" className="pc-btn pc-btn-ghost" onClick={copiar}>{ok ? 'Copiada ✓' : 'Copiar o modelo'}</button>
        <p className="pc-msg-nota">No modelo, troque “[nome da sua loja]” e “[seu link de parceira]”. Sem ele, a indicação não fica marcada.</p>
      </div>
    </div>
  )
}
