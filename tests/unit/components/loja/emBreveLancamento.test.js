import { renderToStaticMarkup } from "react-dom/server";
import CartaoDoProduto from "components/loja/CartaoDoProduto.js";
import Compra, {
  artigoDaEntrada,
  criarUnidade,
  sincronizarUnidades,
} from "components/loja/Compra.js";
import { formatarReais } from "components/loja/dinheiro.js";
import { SLUG_DO_TABULEIRO, produtoPorSlug } from "components/loja/catalogo.js";
import { linkDoProduto } from "components/loja/links.js";

describe("Cards de breve lançamento, valores previstos e personalização em Compra.js", () => {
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
      expect(html).not.toContain("Colocar no carrinho");
    },
  );

  test("tabuleiro-amarelo está à venda com prévia tema amarelo e botão de carrinho", () => {
    const html = renderToStaticMarkup(
      <Compra produto={produtoPorSlug("tabuleiro-amarelo")} compacto />,
    );

    expect(html).toContain("Colocar no carrinho");
    expect(html).toContain('fill="#7de8d8"');
    expect(html).toContain("12x de");
    expect(html).not.toContain("Em breve na loja");
  });

  test.each([
    ["kit-super-duplo", formatarReais(64950)],
    ["kit-tabuleiro-vermelho", formatarReais(37990)],
    ["kit-tabuleiro-amarelo", formatarReais(37990)],
    ["kit-de-carrinhos", formatarReais(9990)],
    ["carrinho-hot-wheels", formatarReais(2990)],
    ["kit-carrinhos-liga-da-justica", formatarReais(6990)],
    ["kit-de-blocos", formatarReais(6990)],
  ])(
    "%s está à venda (%s) com botão de carrinho e sem bloco Em breve",
    (slug, valorEsperado) => {
      const html = renderToStaticMarkup(
        <Compra produto={produtoPorSlug(slug)} compacto />,
      );

      expect(html).toContain(valorEsperado);
      expect(html).toContain("Colocar no carrinho");
      expect(html).not.toContain("Em breve na loja");
    },
  );

  test.each([
    ["kit-super-duplo", `Economize ${formatarReais(9000)}`],
    ["kit-tabuleiro-vermelho", `Economize ${formatarReais(3980)}`],
    ["kit-tabuleiro-amarelo", `Economize ${formatarReais(3980)}`],
  ])("%s exibe o selo %s", (slug, economia) => {
    const html = renderToStaticMarkup(
      <Compra produto={produtoPorSlug(slug)} compacto />,
    );

    expect(html).toContain(economia);
  });

  test("kit-super-duplo à venda exibe combinação, prévia por tema e botão de carrinho", () => {
    const html = renderToStaticMarkup(
      <Compra produto={produtoPorSlug("kit-super-duplo")} compacto />,
    );

    expect(html).toContain("1 Tabuleiro Vermelho + 1 Tabuleiro Amarelo");
    expect(html).toContain("2 Tabuleiros Vermelhos");
    expect(html).toContain("2 Tabuleiros Amarelos");
    expect(html).toContain('fill="#ffd100"');
    expect(html).toContain('fill="#7de8d8"');
    expect(html).toContain("Colocar no carrinho");
  });

  test("vitrine libera compra direta para brinquedos avulsos e mantém Em breve só para verde e azul", () => {
    const htmlAvulso = renderToStaticMarkup(
      <CartaoDoProduto produto={produtoPorSlug("kit-de-carrinhos")} />,
    );
    expect(htmlAvulso).toContain("Colocar no carrinho");
    expect(htmlAvulso).not.toContain("Em breve");

    ["tabuleiro-amarelo", "kit-super-duplo", "kit-tabuleiro-amarelo"].forEach(
      (slug) => {
        const htmlItem = renderToStaticMarkup(
          <CartaoDoProduto produto={produtoPorSlug(slug)} />,
        );
        expect(htmlItem).toContain("Ver produto");
        expect(htmlItem).not.toContain("Em breve");
      },
    );

    ["tabuleiro-verde", "tabuleiro-azul"].forEach((slug) => {
      const htmlEmBreve = renderToStaticMarkup(
        <CartaoDoProduto produto={produtoPorSlug(slug)} />,
      );
      expect(htmlEmBreve).toContain("Em breve");
      expect(htmlEmBreve).toContain("Ver produto");
    });
  });

  test("orienta compra separada para múltiplos nomes e exibe sem nome na prévia vazia", () => {
    const html = renderToStaticMarkup(
      <Compra produto={produtoPorSlug(SLUG_DO_TABULEIRO)} compacto />,
    );

    expect(html).not.toContain("Escolher nomes diferentes para cada unidade");
    expect(html).toContain(
      "Para presentear crianças diferentes ou combinar temas",
    );
    expect(html).toContain("SEM NOME");
    expect(html).toContain("DEFINIDO");
  });

  test("combo com dois tabuleiros exibe seletor de combinação e um campo de nome por tabuleiro", () => {
    const html = renderToStaticMarkup(
      <Compra produto={produtoPorSlug("kit-super-duplo")} compacto />,
    );

    expect(html).toContain("Combinação dos tabuleiros do kit");
    expect(html).toContain("2 Tabuleiros Vermelhos");
    expect(html).toContain("Nome — Tabuleiro Vermelho");
    expect(html).toContain("Nome — Tabuleiro Amarelo");
  });

  test("sincronizarUnidades preserva nomes existentes ao ajustar a quantidade", () => {
    const inicio = [
      criarUnidade(["Vermelho"], { nome: "Pedro", artigoEscolhido: "do" }),
    ];
    const ampliado = sincronizarUnidades(inicio, 3, ["Vermelho"]);

    expect(ampliado).toHaveLength(3);
    expect(ampliado[0].boards[0].nome).toBe("Pedro");
    expect(artigoDaEntrada(ampliado[0].boards[0])).toBe("do");
    expect(ampliado[1].boards[0].nome).toBe("");

    const reduzido = sincronizarUnidades(ampliado, 2, ["Vermelho"]);
    expect(reduzido).toHaveLength(2);
    expect(reduzido[0].boards[0].nome).toBe("Pedro");
  });
});
