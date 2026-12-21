import Link from "next/link";
import { useRouter } from "next/router";
import landing from "components/landing/landing.module.css";
import estilos from "components/landingPresente/presente.module.css";
import Medalhao from "components/nome/Medalhao.js";
import useNomeDaCrianca from "components/nome/useNomeDaCrianca.js";
import useSacola from "components/loja/useSacola.js";
import useLojaPausada, {
  ROTULO_VENDAS_PAUSADAS,
} from "components/loja/useLojaPausada.js";
import { SLUG_DO_TABULEIRO, produtoPorSlug } from "components/loja/catalogo.js";
import PrecoPresente from "components/landingPresente/PrecoPresente.js";
import { nomeNaPeca } from "components/loja/sacola.js";
import { LINK_DEVOLUCAO, LINK_SACOLA } from "components/loja/links.js";
import AvisoDoApp from "components/loja/AvisoDoApp.js";
import AvisoLojaPausada from "components/loja/AvisoLojaPausada.js";
import Galeria from "components/loja/Galeria.js";

function FechamentoPresente() {
  const router = useRouter();
  const tabuleiro = produtoPorSlug(SLUG_DO_TABULEIRO);
  const { nome, artigo } = useNomeDaCrianca();
  const adicionar = useSacola((estado) => estado.adicionar);
  const { vendasPausadas } = useLojaPausada();
  const peca = nomeNaPeca({ nome, artigo });

  function finalizarPresente() {
    if (vendasPausadas) return;
    adicionar({ slug: tabuleiro.slug, nome, artigo });
    router.push(LINK_SACOLA);
  }

  return (
    <section className={estilos.secaoEscura} id="fechar-presente">
      <div className={landing.container}>
        <div className={estilos.fechamento}>
          <div className={estilos.fechamentoPrevia}>
            <div className={estilos.fechamentoGaleria}>
              <Galeria produto={tabuleiro} escuro />
            </div>
            <div className={estilos.fechamentoMedalhao}>
              <Medalhao nome={nome} artigo={artigo} />
            </div>
            <a
              className={`${estilos.editarNomeLink} ${landing.dado}`}
              href="#personalizar-presente"
            >
              {peca ? "Trocar o nome da criança" : "Escrever o nome da criança"}
            </a>
          </div>

          <div className={estilos.fechamentoConteudo}>
            <h2 className={landing.h2}>
              {peca
                ? `Pronto para encomendar o presente ${peca}`
                : "Encomende agora o seu Super Pista"}
            </h2>

            <ul className={estilos.resumoPedido}>
              <li>
                <span>Produto</span>
                <strong>{tabuleiro.nome} (76 × 76 cm)</strong>
              </li>
              <li>
                <span>Personalização na peça 4</span>
                <strong>
                  {peca ? `${peca} (grátis)` : "Marca Super Pista (opcional)"}
                </strong>
              </li>
              <li>
                <span>Aplicativo 3D offline</span>
                <strong>Até 2 aparelhos permanentes</strong>
              </li>
              <li>
                <span>Envio</span>
                <strong>Para todo o Brasil</strong>
              </li>
            </ul>

            <AvisoDoApp variante="escuro" compacto />

            <PrecoPresente produto={tabuleiro} />

            <div className={estilos.fechamentoAcoes}>
              {vendasPausadas && (
                <AvisoLojaPausada variante="escuro" compacto />
              )}

              <button
                className={`${landing.botao} ${estilos.botaoLargo}`}
                type="button"
                disabled={vendasPausadas}
                onClick={finalizarPresente}
              >
                {vendasPausadas
                  ? ROTULO_VENDAS_PAUSADAS
                  : peca
                    ? `Ir para o carrinho com o nome ${peca}`
                    : "Ir para o carrinho agora"}
              </button>

              <ul className={`${estilos.garantiasLinha} ${landing.dado}`}>
                <li>
                  Produção e despacho em até 2 dias úteis após o pagamento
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
                <li>Suporte por e-mail se trocar de celular</li>
              </ul>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

export default FechamentoPresente;
