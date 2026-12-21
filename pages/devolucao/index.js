import Faixa from "components/landing/Faixa.js";
import Moldura from "components/conta/Moldura.js";
import PoliticaDeDevolucao from "components/devolucao/PoliticaDeDevolucao.js";
import { LINK_DEVOLUCAO } from "components/loja/links.js";

// Página com a Política de Trocas, Devoluções e Reembolsos da loja Super Pista.
function PaginaDeDevolucao() {
  return (
    <Moldura
      titulo="Política de Trocas, Devoluções e Reembolsos"
      descricao="Política de trocas, devoluções e reembolsos da Super Pista: direito de arrependimento, garantia legal de 90 dias, custos de frete, prazos e atendimento ao cliente."
      caminho={LINK_DEVOLUCAO}
      indexar
    >
      <PoliticaDeDevolucao />
      <Faixa chegada />
    </Moldura>
  );
}

export default PaginaDeDevolucao;
