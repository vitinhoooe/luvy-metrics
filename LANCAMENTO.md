# LuvyMetrics v2 — guia de lançamento

O código está pronto e o build de produção passa. Para o Luvy funcionar com lojistas de verdade,
faltam só os passos abaixo (contas e chaves são suas: o Claude não cria contas nem mexe em chaves).

---

## 0. Começar do zero (projetos novos, sem herdar nada do Luvy antigo)

Ordem certa, para não dar os erros do Metrics 1:

1. **Código no GitHub primeiro:** commit e push para a `main` (o projeto novo da Vercel importa o que está lá).
2. **Supabase novo** (seção 1): projeto novo, região São Paulo, e o arquivo único `supabase/banco-completo.sql`.
3. **Vercel nova** (seção 3): projeto novo importando o mesmo repositório, com SÓ as variáveis da seção 2.
4. **Domínio:** no projeto antigo (**métricas de amor**) → Settings → Domains → remova `luvymetrics.com.br` (e o `www`). No projeto novo → Settings → Domains → adicione os dois. O DNS não muda: é a mesma conta da Vercel.
5. **Desligar o antigo:** no projeto antigo, Settings → Git → *Disconnect* (para um push não publicar nos dois). Depois de uma semana com o novo funcionando, pode apagar o projeto antigo e pausar o Supabase antigo.
6. **Cakto:** desative produtos e webhooks que apontavam para o site antigo.

## 1. Supabase (banco, login e fotos) · ~20 min

1. Crie um projeto em **supabase.com** (região: São Paulo).
2. Abra **SQL Editor → New query**, cole **todo** o arquivo `supabase/banco-completo.sql` e clique em **Run** (é tudo num arquivo só; pode rodar de novo sem quebrar).
   Ele junta, nesta ordem, os arquivos da pasta `supabase/` (se um dia precisar rodar só um deles):
   1. `schema.sql`
   2. `vitrine.sql`
   3. `fornecedores.sql`
   4. `entrada.sql`
   5. `mercadopago.sql`
   6. `vitrine2.sql` (cria também a pasta pública de imagens `vitrine`)
   7. `relatorio.sql` (histórico e estatísticas de vendas)
   8. `stripe.sql` (assinatura paga pela Stripe: conta criada sozinha)
3. **Authentication → URL Configuration**
   - Site URL: o endereço final (ex.: `https://luvymetrics.com.br`)
   - Redirect URLs: `https://SEU-DOMINIO/auth/callback` e `https://SEU-DOMINIO/auth/callback?next=/nova-senha`
4. **Authentication → SMTP Settings**: ligue o SMTP próprio com o **Resend** (smtp.resend.com, porta 465, usuário `resend`, senha = sua chave do Resend, remetente do seu domínio). Sem isso o Supabase só manda ~2 e-mails por hora e os convites de quem comprou travam.
5. **Authentication → Email Templates → Invite user**: troque o assunto e o texto pelo modelo da seção 7 (o link precisa ser o do modelo, com `token_hash`).
6. (Opcional) **Authentication → Providers → Google**: ligar para o botão "Continuar com o Google".
7. Em **Project Settings → API**, copie: `URL`, `anon key` e `service_role key` (essa é secreta).

## 2. Chaves (variáveis de ambiente)

| Variável | De onde vem |
|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | Supabase → Project Settings → API |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Supabase → Project Settings → API |
| `SUPABASE_SERVICE_ROLE_KEY` | Supabase → Project Settings → API (**secreta**) |
| `LUVY_CHAVE_CRIPTO` | gere no terminal: `openssl rand -base64 32` (guarda o token do Mercado Pago das lojistas criptografado) |
| `ANTHROPIC_API_KEY` | console.anthropic.com → API Keys (crie uma nova) |
| `NEXT_PUBLIC_SITE_URL` | o domínio final, ex.: `https://luvymetrics.com.br` |
| `NEXT_PUBLIC_WPP_SUPORTE` | WhatsApp da equipe com DDD (botão de suporte na landing e “Assinar” nos Planos). Sem ela, os botões somem |
| `NEXT_PUBLIC_INSTAGRAM` | (opcional) Instagram da LuvyMetrics, sem @ |
| `STRIPE_WEBHOOK_SECRET` | Stripe → Developers → Webhooks → seu endpoint → Signing secret (`whsec_...`, **secreta**) |
| `NEXT_PUBLIC_STRIPE_LINK_STARTER` / `_PRO` / `_BUSINESS` | Stripe → Payment Links → copiar o link de cada plano |
| `NEXT_PUBLIC_STRIPE_PORTAL` | Stripe → Settings → Billing → Customer portal → link de login (a cliente troca cartão e cancela sozinha) |

Nunca coloque essas chaves no código nem no Git. No computador ficam no `.env.local` (já ignorado).

## 3. Deploy na Vercel · ~15 min

1. Envie o código: `git push origin main`.
2. Em **vercel.com → Add New → Project**, importe o repositório.
3. Em **Settings → Environment Variables**, cole as variáveis acima (Production).
4. Deploy. Depois, em **Settings → Domains**, ligue o seu domínio.
5. **Não** coloque `LUVY_PREVIA=1` em produção (ela liga as telas de demonstração).

## 4. Teste de ponta a ponta (antes da primeira lojista) · ~30 min

- [ ] Criar conta → "Conte sobre sua loja" → cai no checklist "Deixe sua loja pronta"
- [ ] Importar uma planilha de produtos (testar um CSV salvo pelo Excel)
- [ ] Abrir um produto → enviar 2 fotos pelo celular → escrever a descrição → marcar destaque
- [ ] Vitrine online → enviar logo e capa → escolher cor → ligar a vitrine → configurar entrega (cidade e Brasil, com frete por região)
- [ ] Abrir o link da loja no celular → aviso 18+ → produto → sacola → CEP → pedido
- [ ] Fazer uma venda na loja (Vender) e conferir que o estoque baixou e sumiu do site
- [ ] Pedidos → "Avisar cliente" abre o WhatsApp com a mensagem pronta
- [ ] Atendente IA: ligar e perguntar algo na vitrine (só responde com produtos em estoque)
- [ ] Minha conta → baixar produtos, vendas e clientes em planilha

## 5. Mercado Pago (pagamento online na vitrine)

1. Com a conta Mercado Pago **da loja de teste**, crie uma aplicação em **mercadopago.com.br/developers** (Checkout Pro).
2. Copie o **Access Token de produção** (começa com `APP_USR-`) e cole em **Vitrine online → Mercado Pago**.
3. Faça um pedido pequeno na vitrine pagando com Pix.
4. Confira: o pedido vira **"Pago" sozinho**, o estoque baixa e a venda aparece em Vendas como Pix.
5. **Antes de oferecer para lojistas:** confirme com o Mercado Pago se a conta aceita venda de produtos adultos.

O aviso automático (webhook) só funciona com o site em **https** (depois do deploy).

## 6. Antes de abrir para o público

- [ ] **Termos de uso e Política de privacidade (LGPD)**: as páginas ainda não existem (a coluna “Legal” do rodapé está escondida até lá)
- [ ] **WhatsApp e Instagram de suporte**: preencher `NEXT_PUBLIC_WPP_SUPORTE` e `NEXT_PUBLIC_INSTAGRAM`
- [ ] **Cobrança da assinatura**: configurar a Stripe (seção 7). Sem os links, a tela de Planos volta para o WhatsApp da equipe
- [ ] Beta com até 10 lojistas fundadoras e uma conversa de feedback por mês

## 7. Stripe (assinatura do LuvyMetrics) · ~30 min

**Como funciona:** a pessoa paga na Stripe → a Stripe avisa o Luvy → o Luvy cria a conta e manda o e-mail “crie sua senha” → ela cria a senha, conta sobre a loja e já entra no plano pago (sem teste). Quem já está no teste e assina pelo app só tem o plano atualizado (sem e-mail novo).

1. **Produtos** (Stripe → Product catalog): Starter R$ 97/mês (recorrente), Pro R$ 197/mês (recorrente), Business R$ 1.970 (pagamento único, ou recorrente anual).
2. **Payment Links**, um por plano. Em cada um:
   - *Metadata*: `plano` = `starter`, `pro` ou `business` (é assim que o Luvy sabe o plano);
   - *After payment*: mostrar página de confirmação com o texto: “Pronto! Enviamos um e-mail para você criar sua senha. Procure também no spam.”;
   - coletar e-mail (padrão) e, se quiser, CPF/CNPJ para nota.
3. **Webhook** (Developers → Webhooks → Add endpoint): `https://SEU-DOMINIO/api/stripe/webhook`, com os eventos
   `checkout.session.completed`, `checkout.session.async_payment_succeeded`, `invoice.paid`, `invoice.payment_failed`, `customer.subscription.deleted`.
   Copie o *Signing secret* para `STRIPE_WEBHOOK_SECRET`.
4. **Customer portal** (Settings → Billing): ative e copie o link de login para `NEXT_PUBLIC_STRIPE_PORTAL`.
5. **Teste no modo de teste da Stripe** antes de ativar: compre com o cartão `4242 4242 4242 4242` usando um e-mail seu → chega o convite → crie a senha → crie a loja → Planos mostra o plano pago.
6. **Antes de cobrar de verdade:** confirme com a Stripe que ela aceita o seu negócio (você vende software, não os produtos das lojas, mas o nicho é adulto: vale perguntar ao suporte).

**Modelo do e-mail de convite** (Supabase → Email Templates → Invite user):

- Assunto: `Sua conta LuvyMetrics está pronta: crie sua senha`
- Corpo:

```html
<h2>Bem-vinda ao LuvyMetrics!</h2>
<p>Seu pagamento foi confirmado. Falta só criar sua senha para entrar:</p>
<p><a href="{{ .SiteURL }}/auth/callback?token_hash={{ .TokenHash }}&type=invite&next=/nova-senha">Criar minha senha</a></p>
<p>Depois, conte sobre a sua loja e pronto: seu plano já está ativo.</p>
<p>Se você não fez essa compra, ignore este e-mail.</p>
```

## Onde está cada coisa

- `src/app/(app)/` — app da lojista
- `src/app/loja/` — vitrine pública (o site da loja)
- `src/app/_landing/` — landing page
- `src/lib/mercadopago.ts` — integração com o Mercado Pago
- `src/lib/stripe.ts` e `src/app/api/stripe/webhook/` — assinatura pela Stripe
- `supabase/banco-completo.sql` — banco inteiro num arquivo (gerado a partir dos 8 arquivos da pasta)
- `video/` — vídeos em Remotion (tour da landing: `public/video/luvy-tour.mp4`)
