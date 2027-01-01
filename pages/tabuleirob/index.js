import { useState } from "react";
import { archivo } from "components/midia/fontes.js";
import landing from "components/landing/landing.module.css";
import loja from "components/loja/loja.module.css";
import estilos from "components/landingPresente/presente.module.css";
import { FaixaDosNomes } from "components/loja/Compra.js";
import { SLUG_DO_TABULEIRO, produtoPorSlug } from "components/loja/catalogo.js";
import Faixa from "components/landing/Faixa.js";
import DetalhesRetrateis from "components/landing/DetalhesRetrateis.js";
import Perguntas from "components/landing/Perguntas.js";
import CabecalhoPresente from "components/landingPresente/CabecalhoPresente.js";
import HeroPresente from "components/landingPresente/HeroPresente.js";
import PilaresPresente from "components/landingPresente/PilaresPresente.js";
import DoisJeitos from "components/landingPresente/DoisJeitos.js";
import ProvasESacola from "components/landingPresente/ProvasESacola.js";
import HistoriaCompacta from "components/landingPresente/HistoriaCompacta.js";
import FechamentoPresente from "components/landingPresente/FechamentoPresente.js";
import Seo from "components/loja/Seo.js";

// Variante B da landing page para teste A/B (/tabuleirob).
// Mantida fora da indexação orgânica para não competir com /tabuleiro.
function LandingTabuleiroB() {
  const [abaSolicitada, setAbaSolicitada] = useState(null);
  const tabuleiro = produtoPorSlug(SLUG_DO_TABULEIRO);

  function abrirCondicoesDoNome() {
    setAbaSolicitada((atual) => ({
      id: "nome-da-crianca",
      versao: (atual?.versao || 0) + 1,
    }));
  }

  return (
    <>
      <Seo
        titulo="Super Pista | Presente Personalizado com Mini Cidade em 3D"
        descricao="Dê uma cidade inteira com o nome da criança impresso em MDF e Realidade Aumentada 3D no celular."
        caminho="/tabuleirob"
        indexar={false}
        preCarregarImagens={["/landing/sacola-chegou-poster.webp"]}
      />

      <div
        className={`${archivo.variable} ${landing.pagina} ${loja.pagina} ${estilos.paginaPresente}`}
      >
        <CabecalhoPresente />
        <main>
          <HeroPresente />
          <PilaresPresente />
          <FaixaDosNomes
            id="personalizar-presente"
            produto={tabuleiro}
            destinoCondicoes="#aba-nome-da-crianca"
            aoAbrirCondicoes={abrirCondicoesDoNome}
          />
          <Faixa />
          <DoisJeitos />
          <Faixa />
          <ProvasESacola />
          <HistoriaCompacta />
          <Faixa />
          <DetalhesRetrateis abaSolicitada={abaSolicitada} />
          <Faixa />
          <Perguntas comSeta={false} />
          <Faixa chegada />
          <FechamentoPresente />
        </main>
      </div>

      <style jsx global>{`
        body {
          margin: 0;
          background-color: #fff;
        }

        html {
          scroll-behavior: smooth;
        }

        @media (prefers-reduced-motion: reduce) {
          html {
            scroll-behavior: auto;
          }
        }
      `}</style>
    </>
  );
}

export default LandingTabuleiroB;
