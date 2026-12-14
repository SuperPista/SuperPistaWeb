import Faixa from "components/landing/Faixa.js";
import Moldura from "components/conta/Moldura.js";
import PoliticaDeEntrega from "components/entrega/PoliticaDeEntrega.js";
import { LINK_ENTREGA } from "components/loja/links.js";

// Página com a Política de Entrega e Prazo de Envio da loja Super Pista.
function PaginaDeEntrega() {
  return (
    <Moldura
      titulo="Política de Entrega e Prazo de Envio"
      descricao="Política de entrega e prazo de envio da Super Pista: aprovação de pagamentos, produção e preparação em até 2 dias úteis, produtos personalizados e de pronta entrega, prazos dos Correios ou transportadora, rastreamento e atendimento."
      caminho={LINK_ENTREGA}
      indexar
    >
      <PoliticaDeEntrega />
      <Faixa chegada />
    </Moldura>
  );
}

export default PaginaDeEntrega;
