import Faixa from "components/landing/Faixa.js";
import Moldura from "components/conta/Moldura.js";
import ManualDoUsuario from "components/manual/ManualDoUsuario.js";
import { LINK_MANUAL } from "components/loja/links.js";

// Página do manual completo dos tabuleiros Super Pista (destino do QR Code da
// sacola e dos links de ajuda do site).
function PaginaDoManual() {
  return (
    <Moldura
      titulo="Manual do Tabuleiro"
      descricao="Manual completo dos tabuleiros Super Pista: informações importantes, idade recomendada, requisitos mínimos para celular ou tablet, montagem das peças, ativação do aplicativo 3D (Android; Apple em breve), conservação e atendimento."
      caminho={LINK_MANUAL}
      indexar
    >
      <ManualDoUsuario />
      <Faixa chegada />
    </Moldura>
  );
}

export default PaginaDoManual;
