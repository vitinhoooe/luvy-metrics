import type { Metadata } from 'next'
import Link from 'next/link'
import { Contato } from '../contato'

export const metadata: Metadata = { title: 'Política de Privacidade', description: 'Como o LuvyMetrics coleta, usa, guarda e protege dados pessoais (LGPD).' }

export default function Privacidade() {
  return (
    <>
      <h1>Política de Privacidade</h1>
      <p className="lg-data">Última atualização: 27 de dezembro de 2026</p>

      <p>Esta política explica quais dados pessoais o LuvyMetrics usa, para quê, com quem compartilha e quais são os seus direitos, de acordo com a Lei Geral de Proteção de Dados (LGPD, Lei 13.709/2018). Ela vale junto com os <Link href="/termos">Termos de Uso</Link>.</p>

      <h2>1. Dois papéis diferentes</h2>
      <ul>
        <li><strong>Dados de quem assina o LuvyMetrics</strong> (a loja e quem trabalha nela): aqui o LuvyMetrics é o <strong>controlador</strong>, ou seja, decide como esses dados são usados.</li>
        <li><strong>Dados dos clientes da loja</strong> (quem compra na vitrine ou conversa com o atendente): aqui a <strong>loja é a controladora</strong> e o LuvyMetrics é o <strong>operador</strong>. Usamos esses dados só para prestar o serviço à loja, seguindo as instruções dela. Pedidos sobre esses dados devem ser feitos primeiro à própria loja. Se você nos procurar, encaminhamos para ela.</li>
      </ul>

      <h2>2. Quais dados usamos</h2>
      <div className="lg-tabela">
        <table>
          <thead><tr><th>De quem</th><th>Quais dados</th><th>Para quê</th></tr></thead>
          <tbody>
            <tr><td>Quem assina</td><td>Nome, e-mail, senha (guardada de forma cifrada), dados da loja (nome, cidade, WhatsApp, chave Pix, endereço de retirada)</td><td>Criar e manter a conta, entrar no sistema, mostrar a vitrine</td></tr>
            <tr><td>Quem assina</td><td>Dados do pagamento da assinatura (feito na Stripe; não recebemos o número do cartão)</td><td>Cobrar o plano, liberar o acesso, emitir recibos</td></tr>
            <tr><td>Quem assina</td><td>Produtos, estoque, vendas, fornecedores e relatórios cadastrados</td><td>Funcionamento do sistema</td></tr>
            <tr><td>Vendedoras da loja</td><td>Nome e comissão informados pela loja, e-mail e senha (cifrada) de quem recebe acesso, e as vendas que cada uma registrou</td><td>Permitir que a vendedora registre vendas e que a loja calcule a comissão</td></tr>
            <tr><td>Clientes da loja</td><td>Nome, WhatsApp, endereço de entrega e itens do pedido feito na vitrine</td><td>Registrar o pedido e permitir que a loja entregue</td></tr>
            <tr><td>Clientes da loja</td><td>Nome, WhatsApp (se a loja informar), parcelas, vencimentos e pagamentos das vendas fiado, e peças em condicional, digitados pela loja</td><td>Permitir que a loja controle o que tem a receber e o que está com a cliente, e lembre a cliente da data</td></tr>
            <tr><td>Clientes da loja</td><td>Mensagens trocadas com o atendente virtual</td><td>Responder as perguntas sobre os produtos e a loja</td></tr>
            <tr><td>Todos</td><td>Endereço IP, data e hora de acesso, tipo de navegador</td><td>Segurança, prevenção de fraude e cumprimento do Marco Civil da Internet</td></tr>
          </tbody>
        </table>
      </div>
      <p>Não pedimos dados sensíveis (como saúde ou vida sexual) e pedimos que a loja e os clientes não escrevam esse tipo de informação nas conversas.</p>

      <h2>3. Bases legais</h2>
      <ul>
        <li><strong>Execução de contrato</strong>: para prestar o serviço contratado (art. 7º, V).</li>
        <li><strong>Obrigação legal</strong>: para guardar registros de acesso e dados fiscais pelo tempo que a lei exige (art. 7º, II).</li>
        <li><strong>Legítimo interesse</strong>: para segurança, prevenção de fraude e melhoria do serviço, sempre respeitando os seus direitos (art. 7º, IX).</li>
      </ul>

      <h2>4. Com quem compartilhamos</h2>
      <p>Não vendemos dados pessoais. Compartilhamos só o necessário com empresas que nos ajudam a prestar o serviço:</p>
      <ul>
        <li><strong>Supabase</strong>: banco de dados e login (servidores em São Paulo, Brasil).</li>
        <li><strong>Vercel</strong>: hospedagem do site.</li>
        <li><strong>Stripe</strong>: cobrança da assinatura.</li>
        <li><strong>Resend</strong>: envio de e-mails (confirmação de conta, troca de senha).</li>
        <li><strong>Anthropic</strong>: inteligência artificial do atendente virtual e da importação de planilhas. Recebe as mensagens e o catálogo necessários para gerar a resposta.</li>
        <li><strong>Mercado Pago</strong>: só quando a loja ativa o pagamento on-line na vitrine. Nesse caso, o pagamento é feito direto entre o cliente e a loja.</li>
        <li><strong>Google</strong>: só se você escolher entrar com a conta Google.</li>
      </ul>
      <p>Também podemos compartilhar dados quando uma lei ou ordem judicial exigir.</p>

      <h2>5. Transferência para outros países</h2>
      <p>Alguns desses fornecedores (como Vercel, Stripe, Resend e Anthropic) podem tratar dados fora do Brasil, principalmente nos Estados Unidos. Escolhemos empresas que adotam medidas de proteção compatíveis com a LGPD (art. 33).</p>

      <h2>6. Por quanto tempo guardamos</h2>
      <ul>
        <li>Dados da conta e da loja: enquanto a conta existir. Se você pedir a exclusão, apagamos em até 30 dias, exceto o que a lei mandar guardar.</li>
        <li>Registros de acesso: 6 meses (Marco Civil da Internet, art. 15).</li>
        <li>Dados de cobrança: pelo prazo exigido pela legislação fiscal.</li>
        <li>Conversas do atendente, pedidos da vitrine, vendas fiado e condicionais: enquanto a loja mantiver a conta, ou até a loja pedir a exclusão.</li>
      </ul>

      <h2>7. Segurança</h2>
      <p>Usamos conexão cifrada (HTTPS), senhas guardadas com criptografia, isolamento dos dados de cada loja no banco de dados (uma loja não vê os dados de outra) e chaves de pagamento das lojas guardadas cifradas. Nenhum sistema é 100% seguro. Se acontecer um incidente que traga risco, avisaremos as pessoas afetadas e a Autoridade Nacional de Proteção de Dados (ANPD), como manda a lei.</p>

      <h2>8. Cookies</h2>
      <p>Usamos apenas cookies necessários para manter você conectado e o sistema funcionando. Não usamos cookies de publicidade nem de rastreamento de terceiros.</p>

      <h2>9. Seus direitos</h2>
      <p>Você pode pedir, a qualquer momento (art. 18 da LGPD):</p>
      <ul>
        <li>confirmação de que tratamos seus dados e acesso a eles;</li>
        <li>correção de dados incompletos ou errados;</li>
        <li>anonimização, bloqueio ou exclusão de dados desnecessários;</li>
        <li>portabilidade dos seus dados;</li>
        <li>informação sobre com quem compartilhamos;</li>
        <li>revisão de decisões tomadas só de forma automática.</li>
      </ul>
      <p>Para isso, fale com a gente por <Contato />. Respondemos em até 15 dias. Você também pode reclamar à ANPD (<a href="https://www.gov.br/anpd" target="_blank" rel="noopener noreferrer">gov.br/anpd</a>).</p>

      <h2>10. Menores de idade</h2>
      <p>O LuvyMetrics é para maiores de 18 anos. As compras nas vitrines devem ser feitas por maiores de 18 anos, e as vitrines com produtos adultos pedem confirmação de idade. Não coletamos dados de menores de forma consciente. Se isso acontecer, apagamos os dados assim que soubermos.</p>

      <h2>11. Mudanças nesta política</h2>
      <p>Podemos atualizar esta política. A data no topo mostra a última mudança. Mudanças importantes serão avisadas no sistema ou por e-mail.</p>

      <h2>12. Contato do encarregado</h2>
      <p>Para assuntos de privacidade e proteção de dados, fale com o encarregado do LuvyMetrics por <Contato />.</p>
    </>
  )
}
