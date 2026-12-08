import { renderToStaticMarkup } from "react-dom/server";
import Compra from "components/loja/Compra.js";
import { SLUG_DO_TABULEIRO, produtoPorSlug } from "components/loja/catalogo.js";
import { linkDoProduto } from "components/loja/links.js";

describe("Card de breve lançamento (Azul e Verde) em Compra.js", () => {
  test.each([
    ["tabuleiro-azul", "Tema Azul", "#0057d8"],
    ["tabuleiro-verde", "Tema Verde", "#00a94f"],
  ])(
    "%s exibe o card adaptado com título, descrição exclusiva e atenção para não comprar errado",
    (slug, tema, cor) => {
      const html = renderToStaticMarkup(
        <Compra produto={produtoPorSlug(slug)} compacto />,
      );

      expect(html).toContain(`Breve lançamento: ${tema}`);
      expect(html).toContain(
        `A SUPERPISTA ${tema} será uma mini cidade diferente das que já estão anunciadas no site, com pistas e edifícios exclusivos para este tema.`,
      );
      expect(html).toContain("Atenção para não comprar errado:");
      expect(html).toContain(
        "as cores dos temas é que diferenciam o conteúdo e construções de cada mini cidade. Para saber mais, leia a descrição do item desejado.",
      );
      expect(html).toContain(`--cor-tema:${cor}`);
      expect(html).toContain(`href="${linkDoProduto(SLUG_DO_TABULEIRO)}"`);
    },
  );

  test("tabuleiro-amarelo e kits mantêm o card padrão de Em breve sem o texto de tema", () => {
    ["tabuleiro-amarelo", "kit-de-carrinhos"].forEach((slug) => {
      const html = renderToStaticMarkup(
        <Compra produto={produtoPorSlug(slug)} compacto />,
      );

      expect(html).toContain(
        "Em breve na loja: este produto ainda não está à venda.",
      );
      expect(html).not.toContain("Atenção para não comprar errado:");
    });
  });
});
