import Image from "next/image";
import landing from "components/landing/landing.module.css";
import estilos from "components/landingPresente/presente.module.css";
import useNomeDaCrianca from "components/nome/useNomeDaCrianca.js";
import useLojaPausada from "components/loja/useLojaPausada.js";
import { SLUG_DO_TABULEIRO, produtoPorSlug } from "components/loja/catalogo.js";
import {
  AVISO_ENCARGOS_PARCELAMENTO,
  totalParcelado,
} from "components/loja/Preco.js";
import { formatarReais } from "components/loja/dinheiro.js";
import { nomeNaPeca } from "components/loja/sacola.js";

// Cabeçalho fixo sem links de saída: mostra o valor da parcela e leva direto
// para a personalização ou fechamento do pedido.
function CabecalhoPresente() {
  const tabuleiro = produtoPorSlug(SLUG_DO_TABULEIRO);
  const { nome, artigo } = useNomeDaCrianca();
  const { vendasPausadas } = useLojaPausada();
  const peca = nomeNaPeca({ nome, artigo });

  return (
    <header className={estilos.cabecalho}>
      <div className={`${landing.container} ${estilos.cabecalhoLinha}`}>
        <Image
          className={landing.marca}
          src="/landing/logo-super-pista.webp"
          alt="Super Pista"
          width={640}
          height={414}
          sizes="(min-width: 1055px) 116px, (min-width: 764px) 11vw, 84px"
          priority
        />

        <div className={estilos.cabecalhoAcao}>
          <p className={`${estilos.cabecalhoPreco} ${landing.dado}`}>
            <strong>
              {tabuleiro.parcelas.vezes}x de{" "}
              {formatarReais(tabuleiro.parcelas.valor)} ou{" "}
              {formatarReais(tabuleiro.preco)} à vista
            </strong>
            <span>
              Valor total parcelado{" "}
              {formatarReais(totalParcelado(tabuleiro.parcelas))} ·{" "}
              {AVISO_ENCARGOS_PARCELAMENTO}
            </span>
          </p>
          <a
            className={`${landing.botao} ${landing.botaoCompacto}`}
            href={
              vendasPausadas || peca
                ? "#fechar-presente"
                : "#personalizar-presente"
            }
          >
            {vendasPausadas
              ? "Vendas pausadas"
              : peca
                ? `Garantir o ${peca}`
                : "Personalizar presente"}
          </a>
        </div>
      </div>
    </header>
  );
}

export default CabecalhoPresente;
