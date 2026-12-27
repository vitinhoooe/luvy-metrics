import type { Metadata } from 'next'
import Link from 'next/link'
import { Contato } from '../contato'

export const metadata: Metadata = { title: 'Termos de Uso', description: 'Regras de uso do LuvyMetrics: teste grátis, planos, cobrança, cancelamento e responsabilidades.' }

export default function Termos() {
  return (
    <>
      <h1>Termos de Uso</h1>
      <p className="lg-data">Última atualização: 29 de novembro de 2026</p>

      <p>Estes termos explicam as regras para usar o LuvyMetrics. Ao criar uma conta, você declara que leu e concorda com eles e com a nossa <Link href="/privacidade">Política de Privacidade</Link>.</p>

      <h2>1. O que é o LuvyMetrics</h2>
      <p>O LuvyMetrics é um software on-line, pago por assinatura, para lojas de bem-estar íntimo. Ele oferece controle de estoque, PDV e caixa, cálculo de preço e lucro, vitrine on-line com pedidos, atendente virtual com inteligência artificial e outras ferramentas, de acordo com o plano escolhido.</p>
      <p>O LuvyMetrics é uma ferramenta de gestão. Nós não vendemos produtos aos clientes da sua loja nem participamos das suas vendas. A loja que usa o sistema é a única vendedora dos próprios produtos.</p>

      <h2>2. Quem pode usar</h2>
      <ul>
        <li>Só pessoas com <strong>18 anos ou mais</strong>, com capacidade para contratar.</li>
        <li>Você é responsável por manter sua senha em segredo e por tudo o que for feito na sua conta.</li>
        <li>As informações do cadastro precisam ser verdadeiras e ficar atualizadas.</li>
      </ul>

      <h2>3. Teste grátis</h2>
      <p>Toda conta nova ganha <strong>7 dias grátis</strong> do plano Pro, sem precisar de cartão. Quando o teste acaba, o sistema fica bloqueado: só as páginas de Planos, Minha conta e Ajuda continuam abertas. <strong>Seus dados continuam guardados</strong> e voltam a ficar disponíveis assim que você assinar um plano.</p>

      <h2>4. Planos, preços e cobrança</h2>
      <ul>
        <li>Os planos, o que cada um inclui e os preços em vigor ficam na página de Planos e no site. Os preços de lançamento valem nas condições informadas na oferta.</li>
        <li>O pagamento é feito por cartão, com processamento da <strong>Stripe</strong>. Nós não guardamos os dados do seu cartão.</li>
        <li>Os planos mensais são renovados e cobrados automaticamente todo mês. O plano anual é renovado e cobrado automaticamente a cada 12 meses. A renovação só acontece se você não cancelar antes.</li>
        <li>Se um pagamento falhar, você tem 3 dias para regularizar. Depois disso, o sistema é bloqueado como no fim do teste.</li>
        <li>Podemos mudar os preços. Se isso acontecer, avisamos com pelo menos 30 dias de antecedência e o novo valor só vale a partir da renovação seguinte.</li>
      </ul>

      <h2>5. Cancelamento e direito de arrependimento</h2>
      <ul>
        <li>Você pode cancelar quando quiser, sem multa, pelo link <strong>Gerenciar assinatura</strong> na página de Planos. O acesso continua até o fim do período já pago.</li>
        <li><strong>Arrependimento:</strong> como a contratação é feita pela internet, você pode desistir em até <strong>7 dias</strong> depois do primeiro pagamento e receber todo o valor de volta (art. 49 do Código de Defesa do Consumidor). Para isso, fale com a gente por <Contato />.</li>
        <li>Fora desse prazo, não devolvemos valores de períodos que já começaram.</li>
      </ul>

      <h2>6. Limites de uso</h2>
      <ul>
        <li>O atendente virtual tem limite de conversas por mês, informado no plano (hoje, até 500 conversas por mês nos planos Pro e Business, com até 10 perguntas por conversa). Quando o limite acaba, o cliente é direcionado ao WhatsApp da loja.</li>
        <li>Outras funções com inteligência artificial (como o copiloto e a importação de planilhas) também têm limites mensais por plano.</li>
        <li>É proibido tentar invadir o sistema, acessar dados de outras lojas, revender o acesso, usar robôs para sobrecarregar o serviço ou contornar os limites.</li>
      </ul>

      <h2>7. Responsabilidades da loja</h2>
      <p>Você, como dona ou dono da loja, é responsável por:</p>
      <ul>
        <li>vender somente produtos permitidos por lei, com as autorizações exigidas (por exemplo, da Anvisa, quando for o caso), e cumprir as regras do Código de Defesa do Consumidor nas suas vendas;</li>
        <li>vender produtos adultos somente para maiores de 18 anos. A vitrine pede confirmação de idade quando reconhece produtos adultos no catálogo, mas a responsabilidade pela venda é da loja;</li>
        <li>tudo o que publicar na vitrine: fotos, textos, preços, prazos, frete e trocas;</li>
        <li>as informações que der ao atendente virtual (como prazos, frete e regras da loja);</li>
        <li>os dados dos seus clientes. A loja é a <strong>controladora</strong> desses dados (LGPD) e o LuvyMetrics apenas os processa para prestar o serviço, como explicado na <Link href="/privacidade">Política de Privacidade</Link>;</li>
        <li>suas contas de pagamento (como o Mercado Pago), sua chave Pix e os valores recebidos dos seus clientes. Esses pagamentos vão direto para a loja e não passam pelo LuvyMetrics.</li>
      </ul>

      <h2>8. Atendente com inteligência artificial</h2>
      <p>O atendente virtual responde de forma automática, com base no catálogo e nas informações cadastradas pela loja. Ele pode errar. Por isso, informações importantes (como preço final, frete, prazo e trocas) devem ser confirmadas pela loja, e o próprio atendente oferece o WhatsApp da loja quando não tem certeza. Os clientes da loja são avisados de que estão falando com um atendente virtual.</p>

      <h2>9. Disponibilidade e suporte</h2>
      <p>Fazemos o possível para o sistema ficar no ar o tempo todo, mas podem acontecer paradas para manutenção ou falhas de fornecedores (como hospedagem e internet). Não garantimos funcionamento sem nenhuma interrupção. Recomendamos exportar seus dados de tempos em tempos.</p>

      <h2>10. Seus dados e o fim da conta</h2>
      <p>Os dados que você cadastra são seus. Se você cancelar, eles ficam guardados para você poder voltar. Se quiser apagar a conta e os dados de vez, peça por <Contato />. Alguns registros podem ser mantidos pelo tempo que a lei exigir.</p>

      <h2>11. Suspensão</h2>
      <p>Podemos suspender ou encerrar contas que descumpram estes termos ou a lei, ou que coloquem em risco o serviço ou outras lojas. Quando possível, avisamos antes e explicamos o motivo.</p>

      <h2>12. Limite de responsabilidade</h2>
      <p>O LuvyMetrics é uma ferramenta de apoio. As decisões sobre preço, compra, estoque e vendas são da loja. Respeitados os direitos do consumidor, não respondemos por lucros que a loja deixou de ganhar ou por danos causados por informações erradas cadastradas pela própria loja.</p>

      <h2>13. Mudanças nestes termos</h2>
      <p>Podemos atualizar estes termos. Quando a mudança for importante, avisamos no sistema ou por e-mail antes de ela valer. Se você continuar usando depois do aviso, entende-se que concorda.</p>

      <h2>14. Lei e foro</h2>
      <p>Estes termos seguem a lei brasileira. Se você for consumidor, pode resolver qualquer questão no foro da sua cidade. Nos demais casos, fica escolhido o foro da Comarca do Rio de Janeiro/RJ.</p>

      <h2>15. Contato</h2>
      <p>Dúvidas, pedidos de cancelamento ou de arrependimento: <Contato />.</p>
    </>
  )
}
