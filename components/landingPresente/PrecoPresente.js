import landing from "components/landing/landing.module.css";
import estilos from "components/landingPresente/presente.module.css";
import { NotasDeParcelamento } from "components/loja/Preco.js";
import { formatarReais } from "components/loja/dinheiro.js";

// Bloco compartilhado de preço da variante B da landing, alinhado às exigências
// de exibição do valor à vista, total parcelado e encargos financeiros.
function PrecoPresente({ produto }) {
  return (
    <div className={estilos.precoCaixa}>
      {produto.precoAntes && (
        <span className={`${estilos.precoAntes} ${landing.dado}`}>
          de {formatarReais(produto.precoAntes)}
        </span>
      )}
      <span className={estilos.precoParcela}>
        {produto.parcelas.vezes}x de {formatarReais(produto.parcelas.valor)}
      </span>
      <span className={`${estilos.precoVista} ${landing.dado}`}>
        ou {formatarReais(produto.preco)} à vista no Pix, boleto ou cartão
      </span>
      <NotasDeParcelamento
        parcelas={produto.parcelas}
        className={estilos.parcelamentoNota}
      />
    </div>
  );
}

export default PrecoPresente;
