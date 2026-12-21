import { renderToStaticMarkup } from "react-dom/server";
import Compra, { mensagemNoCarrinho } from "components/loja/Compra.js";
import Resumo from "components/loja/Resumo.js";
import CampoDoNome from "components/nome/CampoDoNome.js";
import Medalhao from "components/nome/Medalhao.js";
import PaginaDoProduto from "pages/loja/[slug].js";
import Sacola from "pages/sacola/index.js";
import { SLUG_DO_TABULEIRO, produtoPorSlug } from "components/loja/catalogo.js";

const mockResumoSacola = {
  pronto: true,
  itens: [],
  quantidade: 0,
  subtotal: 0,
  frete: 0,
  total: 0,
  vazia: true,
};

jest.mock("next/router", () => ({
  useRouter: () => ({
    pathname: "/loja/tabuleiro-vermelho",
    isReady: true,
    query: {},
    events: { on: jest.fn(), off: jest.fn() },
    replace: jest.fn(),
    push: jest.fn(),
  }),
}));

jest.mock("components/conta/useConta.js", () => ({
  __esModule: true,
  default: () => ({ entrou: false, usuario: null, carregando: false }),
}));

jest.mock("components/loja/useSacola.js", () => {
  const useSacola = (seletor) =>
    seletor({
      pronto: mockResumoSacola.pronto,
      linhas: [],
      adicionar: jest.fn(),
      mudarQuantidade: jest.fn(),
      remover: jest.fn(),
    });

  return {
    __esModule: true,
    default: useSacola,
    useResumoDaSacola: () => mockResumoSacola,
  };
});

describe("Ajustes de galeria, acento, condições e avisos sem nome", () => {
  test("galerias dos tabuleiros e kits não repetem a foto duplicada do sol em 3D", () => {
    const vermelho = produtoPorSlug("tabuleiro-vermelho");
    const amarelo = produtoPorSlug("tabuleiro-amarelo");
    const kitA = produtoPorSlug("kit-super-duplo");
    const kitB = produtoPorSlug("kit-tabuleiro-vermelho");
    const kitC = produtoPorSlug("kit-tabuleiro-amarelo");

    expect(
      vermelho.fotos.some((f) => f.src === "/loja/tabuleiro-vermelho-3d.webp"),
    ).toBe(false);
    expect(
      vermelho.fotos.some(
        (f) => f.src === "/loja/tabuleiro-vermelho-ponte.webp",
      ),
    ).toBe(true);

    expect(
      amarelo.fotos.some((f) => f.src === "/loja/tabuleiro-amarelo-3d.webp"),
    ).toBe(false);
    expect(
      amarelo.fotos.some(
        (f) => f.src === "/loja/tabuleiro-amarelo-celular-3d.webp",
      ),
    ).toBe(true);

    expect(
      kitA.fotos.some((f) => f.src === "/loja/tabuleiro-vermelho-3d.webp"),
    ).toBe(false);
    expect(
      kitA.fotos.some((f) => f.src === "/loja/tabuleiro-amarelo-3d.webp"),
    ).toBe(false);
    expect(
      kitB.fotos.some((f) => f.src === "/loja/tabuleiro-vermelho-3d.webp"),
    ).toBe(false);
    expect(
      kitC.fotos.some((f) => f.src === "/loja/tabuleiro-amarelo-3d.webp"),
    ).toBe(false);
  });

  test("CampoDoNome e Medalhao suportam e explicam nomes com acento", () => {
    const htmlCampo = renderToStaticMarkup(
      <CampoDoNome
        nome="João"
        artigo="do"
        aoMudar={jest.fn()}
        aoEscolherArtigo={jest.fn()}
      />,
    );
    expect(htmlCampo).toContain("com ou sem acento");
    expect(htmlCampo).not.toContain("sem acentos");
    expect(htmlCampo).toContain('value="João"');

    const htmlMedalhao = renderToStaticMarkup(
      <Medalhao nome="João" artigo="do" />,
    );
    expect(htmlMedalhao).toContain(
      "Prévia da peça do tabuleiro com o nome JOÃO",
    );
    expect(htmlMedalhao).toContain(">Ã<");
    expect(htmlMedalhao).toContain('fill="#ffd100"');

    const htmlSemNome = renderToStaticMarkup(
      <Medalhao nome="" artigo="do" corTema="amarelo" />,
    );
    expect(htmlSemNome).toContain(
      "Prévia da peça do tabuleiro sem nome definido",
    );
    expect(htmlSemNome).toContain("SEM NOME");
    expect(htmlSemNome).toContain("DEFINIDO");
    expect(htmlSemNome).not.toContain(">DO<");
    expect(htmlSemNome).toContain('fill="#7de8d8"');
  });

  test("Página do produto exibe o botão destacado Veja as condições para a seção de personalização", () => {
    const html = renderToStaticMarkup(
      <PaginaDoProduto produto={produtoPorSlug(SLUG_DO_TABULEIRO)} />,
    );

    expect(html).toContain('href="#personalizacao"');
    expect(html).toContain("Veja as condições");
  });

  test("Compra exibe Veja as condições quando recebe destinoCondicoes e mensagem sem nome na peça", () => {
    const tabuleiro = produtoPorSlug(SLUG_DO_TABULEIRO);
    const html = renderToStaticMarkup(
      <Compra
        produto={tabuleiro}
        compacto
        destinoCondicoes="#personalizacao"
      />,
    );
    expect(html).toContain('href="#personalizacao"');
    expect(html).toContain("Veja as condições");

    expect(
      mensagemNoCarrinho({ quantidade: 1, produto: tabuleiro, peca: null }),
    ).toBe("1 × Tabuleiro Super Pista Vermelho, sem nome na peça.");
    expect(
      mensagemNoCarrinho({
        quantidade: 1,
        produto: tabuleiro,
        peca: "DO MARIO",
      }),
    ).toBe("1 × Tabuleiro Super Pista Vermelho, com o nome DO MARIO.");

    const carrinhos = produtoPorSlug("kit-de-carrinhos");
    expect(
      mensagemNoCarrinho({ quantidade: 1, produto: carrinhos, peca: null }),
    ).toBe("1 × Kit 5 Carrinhos Hot Wheels.");
  });

  test("Sacola destaca Sem nome na peça com a mesma etiqueta dos itens com nome", () => {
    const tabuleiro = produtoPorSlug(SLUG_DO_TABULEIRO);
    Object.assign(mockResumoSacola, {
      pronto: true,
      itens: [
        {
          slug: tabuleiro.slug,
          quantidade: 1,
          nome: "Amanda",
          artigo: "da",
          chave: `${tabuleiro.slug}:da:AMANDA`,
          produto: tabuleiro,
          valor: tabuleiro.preco,
        },
        {
          slug: tabuleiro.slug,
          quantidade: 1,
          nome: "",
          artigo: "",
          chave: tabuleiro.slug,
          produto: tabuleiro,
          valor: tabuleiro.preco,
        },
      ],
      quantidade: 2,
      subtotal: tabuleiro.preco * 2,
      frete: 0,
      total: tabuleiro.preco * 2,
      vazia: false,
    });

    const html = renderToStaticMarkup(<Sacola />);
    expect(html).toContain("DA AMANDA");
    expect(html).toMatch(
      /Nome na peça<span class="[^"]*etiqueta[^"]*">Sem nome na peça<\/span>/,
    );
  });

  test("Resumo exibe Nome na peça: Sem nome na peça apenas em itens personalizáveis sem nome", () => {
    const tabuleiro = produtoPorSlug(SLUG_DO_TABULEIRO);
    const carrinhos = produtoPorSlug("kit-de-carrinhos");

    const html = renderToStaticMarkup(
      <Resumo
        titulo="Seu pedido"
        comItens
        contas={{
          itens: [
            {
              slug: tabuleiro.slug,
              quantidade: 1,
              nome: "Amanda",
              artigo: "da",
              chave: `${tabuleiro.slug}:da:AMANDA`,
              produto: tabuleiro,
              valor: tabuleiro.preco,
            },
            {
              slug: tabuleiro.slug,
              quantidade: 1,
              nome: "",
              artigo: "",
              chave: tabuleiro.slug,
              produto: tabuleiro,
              valor: tabuleiro.preco,
            },
            {
              slug: carrinhos.slug,
              quantidade: 1,
              nome: "",
              artigo: "",
              chave: carrinhos.slug,
              produto: carrinhos,
              valor: carrinhos.preco,
            },
          ],
          subtotal: tabuleiro.preco * 2 + carrinhos.preco,
          frete: 0,
          total: tabuleiro.preco * 2 + carrinhos.preco,
        }}
      />,
    );

    expect(html).toContain("Nome na peça: DA AMANDA");
    expect(html).toContain("Nome na peça: Sem nome na peça");
    expect(html.match(/Nome na peça:/g)).toHaveLength(2);
  });
});
