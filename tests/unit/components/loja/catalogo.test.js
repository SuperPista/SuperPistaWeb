import fs from "node:fs";
import path from "node:path";
import payment from "models/payment.js";
import {
  KITS,
  SLUG_DO_TABULEIRO,
  TABULEIROS,
  combinacaoDeTabuleiros,
  produtoPorSlug,
  produtosDaColecao,
  todosOsProdutos,
} from "components/loja/catalogo.js";

describe("components/loja/catalogo.js", () => {
  describe(".todosOsProdutos()", () => {
    test("every slug is unique and fits in an address", () => {
      const slugs = todosOsProdutos().map((produto) => produto.slug);

      expect(new Set(slugs).size).toBe(slugs.length);
      slugs.forEach((slug) => expect(slug).toMatch(/^[a-z0-9-]+$/));
    });

    test("every product has its own name and unique description", () => {
      const produtos = todosOsProdutos();

      ["nome", "nomeCurto", "resumo"].forEach((campo) => {
        const valores = produtos.map((produto) => produto[campo]);

        expect(new Set(valores).size).toBe(produtos.length);
      });
    });

    test.each(todosOsProdutos())(
      "$slug has what the screens need",
      (produto) => {
        expect([TABULEIROS, KITS]).toContain(produto.colecao);
        expect(produto.nome).toEqual(expect.any(String));
        expect(produto.nomeCurto).toEqual(expect.any(String));
        expect(produto.resumo.length).toBeGreaterThan(0);
        expect(Number.isInteger(produto.preco)).toBe(true);
        expect(produto.preco).toBeGreaterThan(0);
        expect(produto.parcelas).toEqual({
          vezes: payment.maxInstallments(produto.preco),
          valor: expect.any(Number),
          total: expect.any(Number),
        });
        expect(Number.isInteger(produto.parcelas.valor)).toBe(true);
        expect(Number.isInteger(produto.parcelas.total)).toBe(true);
        expect(produto.garantias.join(" ").toLowerCase()).not.toContain(
          "frete grátis",
        );
        // os cartões, a sacola e a galeria contam com a primeira foto
        expect(produto.fotos.length).toBeGreaterThan(0);
        produto.fotos.forEach((foto) => {
          expect(foto.src).toMatch(/^\/[a-z0-9/-]+\.webp$/);
          expect(
            fs.existsSync(path.join(process.cwd(), "public", foto.src)),
          ).toBe(true);
          expect(foto.descricao).toEqual(expect.any(String));
          expect(foto.largura).toBeGreaterThan(0);
          expect(foto.altura).toBeGreaterThan(0);
        });
      },
    );
  });

  describe(".produtosDaColecao()", () => {
    test("the red board comes first, with the photo of the showcase", () => {
      const [destaque] = produtosDaColecao(TABULEIROS);

      expect(destaque.slug).toBe(SLUG_DO_TABULEIRO);
      expect(destaque.fotos[0].src).toEqual(expect.any(String));
    });

    test("every board is a city of its own, with a color", () => {
      const tabuleiros = produtosDaColecao(TABULEIROS);

      expect(tabuleiros.map((produto) => produto.cor.nome)).toEqual([
        "Vermelho",
        "Amarelo",
        "Verde",
        "Azul",
      ]);
      tabuleiros.forEach((produto) => {
        expect(produto.aceitaNome).toBe(true);
        expect(produto.comAplicativo).toBe(true);
        expect(produto.resumo).toContain("Realidade Aumentada");
        expect(produto.cor.tinta).toMatch(/^#[0-9a-f]{6}$/);
      });
    });

    test("red and yellow boards and all kits are for sale, keeping green and blue as Em breve", () => {
      const aVenda = todosOsProdutos()
        .filter((produto) => !produto.emBreve)
        .map((produto) => produto.slug);
      const emBreve = todosOsProdutos()
        .filter((produto) => produto.emBreve)
        .map((produto) => produto.slug);

      expect(aVenda).toEqual([
        SLUG_DO_TABULEIRO,
        "tabuleiro-amarelo",
        "kit-super-duplo",
        "kit-tabuleiro-vermelho",
        "kit-tabuleiro-amarelo",
        "kit-de-carrinhos",
        "carrinho-hot-wheels",
        "kit-carrinhos-liga-da-justica",
        "kit-de-blocos",
      ]);
      expect(emBreve).toEqual(["tabuleiro-verde", "tabuleiro-azul"]);
    });

    test("green and blue boards use 4:3 launch artwork and theme launch cards, keeping yellow untouched", () => {
      ["tabuleiro-verde", "tabuleiro-azul"].forEach((slug) => {
        const produto = produtoPorSlug(slug);
        expect(produto.fotos[0].src).toBe(`/loja/${slug}-lancamento.webp`);
        expect(produto.fotos[0].largura).toBe(1600);
        expect(produto.fotos[0].altura).toBe(1200);
        expect(produto.fotos[0].ilustrativa).toBe(true);
        expect(produto.fotos[0].recortada).toBeFalsy();
        expect(produto.avisoLancamento).toEqual(
          expect.objectContaining({
            titulo: expect.stringContaining("Breve lançamento:"),
            atencaoTitulo: "Atenção para não comprar errado:",
          }),
        );
      });

      const amarelo = produtoPorSlug("tabuleiro-amarelo");
      expect(amarelo.emBreve).toBe(false);
      expect(amarelo.avisoLancamento).toBeNull();
      expect(amarelo.fotos.length).toBeGreaterThan(4);
    });

    test("kits have official prices, discounts and board combinations matching docs", () => {
      const kits = produtosDaColecao(KITS);

      expect(kits.map((produto) => produto.slug)).toEqual([
        "kit-super-duplo",
        "kit-tabuleiro-vermelho",
        "kit-tabuleiro-amarelo",
        "kit-de-carrinhos",
        "carrinho-hot-wheels",
        "kit-carrinhos-liga-da-justica",
        "kit-de-blocos",
      ]);

      expect(produtoPorSlug("kit-super-duplo")).toMatchObject({
        preco: 73450,
        precoAntes: 84990,
        parcelas: { vezes: 12, valor: 7414, total: 88963 },
        economia: 11540,
        emBreve: false,
        aceitaNome: true,
        comAplicativo: true,
        tabuleiros: ["Vermelho", "Amarelo"],
      });
      expect(
        combinacaoDeTabuleiros(
          produtoPorSlug("kit-super-duplo"),
          "vermelho-vermelho",
        ).tabuleiros,
      ).toEqual(["Vermelho", "Vermelho"]);

      expect(produtoPorSlug("kit-tabuleiro-vermelho")).toMatchObject({
        preco: 41470,
        precoAntes: 48990,
        parcelas: { vezes: 12, valor: 4189, total: 50260 },
        economia: 7520,
        emBreve: false,
      });
      expect(produtoPorSlug("kit-tabuleiro-amarelo")).toMatchObject({
        preco: 41470,
        precoAntes: 48990,
        parcelas: { vezes: 12, valor: 4189, total: 50260 },
        economia: 7520,
        emBreve: false,
      });
      expect(produtoPorSlug("kit-de-carrinhos")).toMatchObject({
        preco: 9990,
        precoAntes: null,
        parcelas: { vezes: 9, valor: 1305, total: 11738 },
      });
      expect(produtoPorSlug("carrinho-hot-wheels")).toMatchObject({
        preco: 2790,
        precoAntes: null,
        parcelas: { vezes: 2, valor: 1531, total: 3062 },
      });
      expect(produtoPorSlug("kit-carrinhos-liga-da-justica")).toMatchObject({
        preco: 6990,
        precoAntes: null,
        parcelas: { vezes: 6, valor: 1319, total: 7912 },
      });
      expect(produtoPorSlug("kit-de-blocos")).toMatchObject({
        preco: 6490,
        precoAntes: null,
        parcelas: { vezes: 6, valor: 1226, total: 7351 },
      });
      expect(produtoPorSlug("kit-de-blocos").resumo).toContain("284 peças");

      [
        "kit-de-carrinhos",
        "carrinho-hot-wheels",
        "kit-carrinhos-liga-da-justica",
        "kit-de-blocos",
      ].forEach((slug) => {
        const kit = produtoPorSlug(slug);
        expect(kit.aceitaNome).toBe(false);
        expect(kit.comAplicativo).toBe(false);
        expect(kit.emBreve).toBe(false);
      });
    });

    test("the two collections hold the whole catalog", () => {
      expect([
        ...produtosDaColecao(TABULEIROS),
        ...produtosDaColecao(KITS),
      ]).toEqual(todosOsProdutos());
    });
  });

  describe(".produtoPorSlug()", () => {
    test("with a known slug", () => {
      expect(produtoPorSlug("tabuleiro-azul").nome).toBe(
        "Tabuleiro Super Pista Azul",
      );
    });

    test("with an unknown slug", () => {
      expect(produtoPorSlug("nao-existe")).toBeNull();
    });
  });
});
