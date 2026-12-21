import Link from "next/link";
import { useRouter } from "next/router";
import estilos from "components/landing/landing.module.css";
import useNomeDaCrianca from "components/nome/useNomeDaCrianca.js";
import useSacola from "components/loja/useSacola.js";
import useLojaPausada, {
  ROTULO_VENDAS_PAUSADAS,
} from "components/loja/useLojaPausada.js";
import { formatarReais } from "components/loja/dinheiro.js";
import { nomeNaPeca } from "components/loja/sacola.js";
import { SLUG_DO_TABULEIRO, produtoPorSlug } from "components/loja/catalogo.js";
import { LINK_DEVOLUCAO, LINK_SACOLA } from "components/loja/links.js";
import AvisoDoApp from "components/loja/AvisoDoApp.js";
import AvisoLojaPausada from "components/loja/AvisoLojaPausada.js";
import Galeria from "components/loja/Galeria.js";
import { NotasDeParcelamento } from "components/loja/Preco.js";

// Fim da landing e o único ponto dela que sai da página: o botão põe o
// tabuleiro na sacola, com o nome escrito na dobra da personalização, e leva
// para a sacola. O preço vem do catálogo, o mesmo da loja.
function Oferta() {
  const router = useRouter();
  const tabuleiro = produtoPorSlug(SLUG_DO_TABULEIRO);
  const { nome, artigo } = useNomeDaCrianca();
  const adicionar = useSacola((estado) => estado.adicionar);
  const { vendasPausadas } = useLojaPausada();
  const peca = nomeNaPeca({ nome, artigo });

  function comprar() {
    if (vendasPausadas) return;
    adicionar({ slug: tabuleiro.slug, nome, artigo });
    router.push(LINK_SACOLA);
  }

  return (
    <section className={`${estilos.secao} ${estilos.escuro}`} id="comprar">
      <div className={`${estilos.container} ${estilos.oferta}`}>
        <div className={estilos.ofertaGaleria}>
          <Galeria produto={tabuleiro} escuro />
        </div>

        <h2 className={estilos.h2}>Imagine essa cara quando a sacola chegar</h2>
        <p className={estilos.lead}>
          As quatro peças de MDF, a sacola reforçada, o acesso ao aplicativo de
          Realidade Aumentada e o nome da criança impresso na cidade, sem custo
          a mais.
        </p>

        <AvisoDoApp variante="escuro" className={estilos.ofertaAviso} />

        <p className={estilos.preco}>
          <span className={`${estilos.precoAntes} ${estilos.dado}`}>
            de {formatarReais(tabuleiro.precoAntes)}
          </span>
          <span className={estilos.precoAgora}>
            {tabuleiro.parcelas.vezes}x de{" "}
            {formatarReais(tabuleiro.parcelas.valor)}
          </span>
          <span className={`${estilos.aVista} ${estilos.dado}`}>
            ou {formatarReais(tabuleiro.preco)} à vista
          </span>
          <NotasDeParcelamento
            parcelas={tabuleiro.parcelas}
            className={estilos.parcelamentoNota}
          />
        </p>

        {vendasPausadas && (
          <AvisoLojaPausada variante="escuro" className={estilos.ofertaAviso} />
        )}

        <button
          className={estilos.botao}
          type="button"
          disabled={vendasPausadas}
          onClick={comprar}
        >
          {vendasPausadas
            ? ROTULO_VENDAS_PAUSADAS
            : "Quero ver essa cara em casa"}
        </button>

        {!vendasPausadas && peca && (
          <p className={`${estilos.ofertaNome} ${estilos.dado}`}>
            Vai para o carrinho com o nome {peca}.
          </p>
        )}

        <ul className={`${estilos.garantia} ${estilos.dado}`}>
          <li>
            Até 2 dias úteis para produção e despacho após confirmação do
            pagamento
          </li>
          <li>
            Garantia legal de 90 dias ·{" "}
            <Link
              href={LINK_DEVOLUCAO}
              target="_blank"
              rel="noopener noreferrer"
            >
              Política de trocas e devoluções
            </Link>
          </li>
          <li>Pagamento por Pix, boleto ou cartão</li>
        </ul>
      </div>
    </section>
  );
}

export default Oferta;
