import estilos from "components/home/home.module.css";
import Faixa from "components/landing/Faixa.js";
import Moldura from "components/conta/Moldura.js";
import Aplicativo from "components/home/Aplicativo.js";
import { LINK_APLICATIVO } from "components/loja/links.js";

// Como ativar o aplicativo, para quem já comprou o tabuleiro. É o mesmo
// caminho de quatro passos que aparece ao lado das telas da conta. O título
// da página existe para o leitor de tela; para quem vê, a seção já diz o que é.
function PaginaDoAplicativo() {
  return (
    <Moldura
      titulo="Como Ativar o Aplicativo com Realidade Aumentada"
      descricao="Como ativar o aplicativo Super Pista (disponível para Android na Play Store; versão para Apple em breve): baixe o app, crie a conta, digite o código do seu pedido e veja a cidade em 3D."
      caminho={LINK_APLICATIVO}
      indexar
    >
      <h1 className={estilos.somenteLeitor}>Aplicativo Super Pista</h1>
      <Aplicativo />
      <Faixa />
    </Moldura>
  );
}

export default PaginaDoAplicativo;
