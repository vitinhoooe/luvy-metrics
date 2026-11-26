import { ListaGuias } from '../../(app)/ajuda/Guias'

export default function PreviaAjuda() {
  return (
    <>
      <div className="lv-top"><div><h1>Ajuda e tutoriais</h1><p>Passo a passo com as telas do Luvy: da planilha ao primeiro pedido pago.</p></div></div>
      <ListaGuias previa />
    </>
  )
}
