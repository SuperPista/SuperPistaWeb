import { QuadroDeAviso } from "components/loja/AvisoDoApp.js";
import {
  AVISO_VENDAS_PAUSADAS,
  TITULO_VENDAS_PAUSADAS,
} from "components/loja/useLojaPausada.js";

function AvisoLojaPausada({
  variante = "claro",
  compacto = false,
  className = "",
}) {
  return (
    <QuadroDeAviso
      variante={variante}
      compacto={compacto}
      className={className}
      role="status"
      titulo={TITULO_VENDAS_PAUSADAS}
    >
      {AVISO_VENDAS_PAUSADAS}
    </QuadroDeAviso>
  );
}

export default AvisoLojaPausada;
