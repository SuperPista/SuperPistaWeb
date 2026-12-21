import { renderToStaticMarkup } from "react-dom/server";
import CartaoDoProduto from "components/loja/CartaoDoProduto.js";
import Compra, {
  FaixaDosNomes,
  artigoDaEntrada,
  criarUnidade,
  sincronizarUnidades,
} from "components/loja/Compra.js";
import {
  AVISO_ENCARGOS_PARCELAMENTO,
  totalParcelado,
} from "components/loja/Preco.js";
import { formatarReais } from "components/loja/dinheiro.js";
import {
  SLUG_DO_TABULEIRO,
  produtoPorSlug,
  todosOsProdutos,
} from "components/loja/catalogo.js";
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
    ["kit-super-duplo", formatarReais(73450), 12, formatarReais(88963)],
    ["kit-tabuleiro-vermelho", formatarReais(41470), 12, formatarReais(50260)],
    ["kit-tabuleiro-amarelo", formatarReais(41470), 12, formatarReais(50260)],
    ["kit-de-carrinhos", formatarReais(9990), 9, formatarReais(11738)],
    ["carrinho-hot-wheels", formatarReais(2790), 2, formatarReais(3062)],
    [
      "kit-carrinhos-liga-da-justica",
      formatarReais(6990),
      6,
      formatarReais(7912),
    ],
    ["kit-de-blocos", formatarReais(6490), 6, formatarReais(7351)],
  ])(
    "%s está à venda (%s à vista / %ix parcelado total %s) com parcelamento e aviso legal",
    (slug, valorEsperado, vezesEsperadas, totalEsperado) => {
      const html = renderToStaticMarkup(
        <Compra produto={produtoPorSlug(slug)} compacto />,
      );

      expect(html).toContain(valorEsperado);
      expect(html).toContain(`${vezesEsperadas}x de`);
      expect(html).toContain(`Valor total parcelado ${totalEsperado}`);
      expect(html).toContain(AVISO_ENCARGOS_PARCELAMENTO);
      expect(html).toContain("Colocar no carrinho");
      expect(html).not.toContain("Em breve na loja");
    },
  );

  test.each([
    ["kit-super-duplo", `Economize ${formatarReais(11540)}`],
    ["kit-tabuleiro-vermelho", `Economize ${formatarReais(7520)}`],
    ["kit-tabuleiro-amarelo", `Economize ${formatarReais(7520)}`],
  ])("%s exibe o selo %s", (slug, economia) => {
    const html = renderToStaticMarkup(
      <Compra produto={produtoPorSlug(slug)} compacto />,
    );

    expect(html).toContain(economia);
  });

  test("vitrine exibe formato completo com parcelamento e aviso legal em todos os produtos ativos", () => {
    const ativos = todosOsProdutos().filter((produto) => !produto.emBreve);

    ativos.forEach((produto) => {
      const html = renderToStaticMarkup(<CartaoDoProduto produto={produto} />);
      const totalEsperado = formatarReais(totalParcelado(produto.parcelas));

      expect(html).toContain(`${produto.parcelas.vezes}x de`);
      expect(html).toContain(`ou ${formatarReais(produto.preco)} à vista`);
      expect(html).toContain(`Valor total parcelado ${totalEsperado}`);
      expect(html).toContain(AVISO_ENCARGOS_PARCELAMENTO);
    });

    ativos
      .filter((produto) => produto.precoAntes)
      .forEach((produto) => {
        const html = renderToStaticMarkup(
          <CartaoDoProduto produto={produto} />,
        );
        expect(html).toContain("precoAntes");
        expect(html).toContain(`de ${formatarReais(produto.precoAntes)}`);
      });

    ativos
      .filter((produto) => !produto.precoAntes)
      .forEach((produto) => {
        const html = renderToStaticMarkup(
          <CartaoDoProduto produto={produto} />,
        );
        expect(html).not.toContain("precoAntes");
      });
  });

  test("totalParcelado calcula fallback quando total explícito não é informado", () => {
    expect(totalParcelado({ vezes: 12, valor: 2430 })).toBe(29160);
    expect(totalParcelado({ vezes: 12, valor: 270, total: 3250 })).toBe(3250);
    expect(totalParcelado(null)).toBeNull();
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

  test("combo com dois tabuleiros exibe seletor de combinação e campos lado a lado sem repetir regras", () => {
    const html = renderToStaticMarkup(
      <Compra produto={produtoPorSlug("kit-super-duplo")} compacto />,
    );

    expect(html).toContain("Combinação dos tabuleiros do kit");
    expect(html).toContain("2 Tabuleiros Vermelhos");
    expect(html).toContain("Nome — Tabuleiro Vermelho");
    expect(html).toContain("Nome — Tabuleiro Amarelo");
    expect(html).toContain("nomeLista");
    expect(html).toContain("nomeUnidadeCampo");
    expect(html).toContain("campoEmpilhado");
    expect(html).toContain('spellCheck="false"');
    expect(html).toContain("nomeRegras");
    expect(html.match(/Um nome só, com até 10 letras/g)).toHaveLength(1);
    expect(html.match(/As letras têm cerca de 3 cm/g)).toHaveLength(1);

    const htmlFaixa = renderToStaticMarkup(
      <FaixaDosNomes
        produto={produtoPorSlug("kit-super-duplo")}
        destinoCondicoes="#detalhes-tabuleiros"
      />,
    );
    expect(htmlFaixa).toContain('id="personalizar-nomes"');
    expect(htmlFaixa).toContain("faixaNomesGrade");
    expect(htmlFaixa).toContain("faixaNomesCartao");
    expect(htmlFaixa).toContain("faixaNomesPrevia");
    expect(htmlFaixa).toContain("Nome — Tabuleiro Vermelho");
    expect(htmlFaixa).toContain("Nome — Tabuleiro Amarelo");
    expect(htmlFaixa).toContain("Colocar no carrinho");
    expect(htmlFaixa.match(/Um nome só, com até 10 letras/g)).toHaveLength(1);

    const htmlFaixaUnitario = renderToStaticMarkup(
      <FaixaDosNomes
        produto={produtoPorSlug(SLUG_DO_TABULEIRO)}
        destinoCondicoes="#personalizacao"
      />,
    );
    expect(htmlFaixaUnitario).toContain("faixaNomesCartaoUnico");
    expect(htmlFaixaUnitario).toContain("faixaNomesPreviaUnica");
    expect(htmlFaixaUnitario).toContain("Veja as condições");
    expect(htmlFaixaUnitario).toContain("Colocar no carrinho");
    expect(
      htmlFaixaUnitario.match(/Um nome só, com até 10 letras/g),
    ).toHaveLength(1);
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
