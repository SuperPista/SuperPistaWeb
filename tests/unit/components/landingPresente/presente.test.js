import fs from "node:fs";
import path from "node:path";
import { renderToStaticMarkup } from "react-dom/server";
import LandingTabuleiroB from "pages/tabuleirob/index.js";
import CabecalhoPresente from "components/landingPresente/CabecalhoPresente.js";
import HeroPresente, {
  MIDIAS_DO_PALCO,
} from "components/landingPresente/HeroPresente.js";
import PilaresPresente from "components/landingPresente/PilaresPresente.js";
import ProvasESacola, {
  VIDEOS_PROVA,
} from "components/landingPresente/ProvasESacola.js";
import HistoriaCompacta from "components/landingPresente/HistoriaCompacta.js";
import FechamentoPresente from "components/landingPresente/FechamentoPresente.js";
import {
  TEXTO_AVISO_APP,
  TITULO_AVISO_APP,
} from "components/loja/AvisoDoApp.js";
import {
  AVISO_ENCARGOS_PARCELAMENTO,
  totalParcelado,
} from "components/loja/Preco.js";
import { formatarReais } from "components/loja/dinheiro.js";
import { SLUG_DO_TABULEIRO, produtoPorSlug } from "components/loja/catalogo.js";

jest.mock("next/head", () => ({
  __esModule: true,
  default: function Head({ children }) {
    return <>{children}</>;
  },
}));

jest.mock("next/router", () => ({
  useRouter: () => ({
    pathname: "/tabuleirob",
    isReady: true,
    query: {},
    events: { on: jest.fn(), off: jest.fn() },
    push: jest.fn(),
    replace: jest.fn(),
  }),
}));

describe("Landing page alternativa (/tabuleirob)", () => {
  test("renderiza desindexada no SEO e com a estrutura completa da variante B", () => {
    const html = renderToStaticMarkup(<LandingTabuleiroB />);
    const tabuleiro = produtoPorSlug(SLUG_DO_TABULEIRO);

    expect(html).toContain('name="robots" content="noindex, nofollow"');
    expect(html).not.toContain('rel="canonical"');
    expect(html).not.toContain("<footer");
    expect(html).toContain("Veja as condições");
    expect(html).toContain('href="#aba-nome-da-crianca"');
    expect(html).toContain('id="personalizar-presente"');
    expect(html).toContain("faixaNomesCartaoUnico");
    expect(html).toContain("faixaNomesPreviaUnica");
    expect(html).toContain("Todos os detalhes do produto");
    expect(html).toContain('href="/loja/descricao/tabuleiro-vermelho-3.jpg"');
    expect(html).toContain("Sayuri e Murilo com poucas letras");
    expect(html).toContain("Ampliar imagem");
    expect(html).toContain("Política de Trocas, Devoluções e Reembolsos");
    expect(html).toContain("Política de Entrega e Prazo de Envio");
    expect(html).toContain(`Foto 1 de ${tabuleiro.fotos.length}`);
    expect(html).toContain(TITULO_AVISO_APP);
    expect(html).toContain(TEXTO_AVISO_APP);
    expect(html).toContain("A chegada");
    expect(html).toContain('id="perguntas"');
    expect(html).toContain("Ainda ficou com dúvida?");
    expect(html).toContain('href="/devolucao"');
    expect(html).toContain("Política de trocas e devoluções");

    const totalEsperado = formatarReais(totalParcelado(tabuleiro.parcelas));
    const htmlCabecalho = renderToStaticMarkup(<CabecalhoPresente />);
    const htmlHero = renderToStaticMarkup(
      <HeroPresente destinoCondicoes="#aba-nome-da-crianca" />,
    );
    const htmlFechamento = renderToStaticMarkup(<FechamentoPresente />);

    expect(htmlCabecalho).toContain("à vista");

    [htmlCabecalho, htmlHero, htmlFechamento].forEach((blocoPreco) => {
      expect(blocoPreco).toContain(`Valor total parcelado ${totalEsperado}`);
      expect(blocoPreco).toContain(AVISO_ENCARGOS_PARCELAMENTO);
    });

    [
      htmlCabecalho,
      htmlHero,
      renderToStaticMarkup(<PilaresPresente />),
      renderToStaticMarkup(<HistoriaCompacta />),
      renderToStaticMarkup(<ProvasESacola />),
      htmlFechamento,
    ].forEach((blocoHtml) => {
      expect(blocoHtml.toLowerCase()).not.toContain("frete grátis");
    });
  });

  test("todas as mídias do palco interativo e das provas existem em public/", () => {
    const arquivos = [
      ...MIDIAS_DO_PALCO.flatMap((item) =>
        item.poster ? [item.src, item.poster] : [item.src],
      ),
      ...VIDEOS_PROVA.flatMap((item) => [item.src, item.poster]),
      "/loja/tabuleiro-vermelho-brinquedos.webp",
      "/loja/tabuleiro-vermelho-3d.webp",
      "/loja/tabuleiro-vermelho-sacola.webp",
      "/landing/alexander.webp",
      "/landing/logo-super-pista.webp",
    ];

    arquivos.forEach((relativo) => {
      const caminho = path.join(process.cwd(), "public", relativo);
      expect(fs.existsSync(caminho)).toBe(true);
    });
  });

  test("sitemap.xml não lista a rota de teste A/B /tabuleirob", () => {
    const caminhoSitemap = path.join(process.cwd(), "public", "sitemap.xml");
    const conteudo = fs.readFileSync(caminhoSitemap, "utf-8");

    expect(conteudo).not.toContain("/tabuleirob");
  });
});
