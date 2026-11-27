// Mesmo aviso da Stripe em outro endereço: /api/webhooks/stripe (igual a /api/stripe/webhook).
// Use qualquer um dos dois no painel da Stripe; a lógica fica em src/lib/stripe.ts.
export { POST } from '../../stripe/webhook/route'
