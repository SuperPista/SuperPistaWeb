import { renderToStaticMarkup } from "react-dom/server";
import PaginaDeDevolucao from "pages/devolucao/index.js";
import PoliticaDeDevolucao, {
  SECOES_DA_DEVOLUCAO,
} from "components/devolucao/PoliticaDeDevolucao.js";
import ResumoDeDevolucao from "components/devolucao/ResumoDeDevolucao.js";
import Rodape from "components/home/Rodape.js";
import Moldura from "components/conta/Moldura.js";
import { LINK_DEVOLUCAO, LINK_ENTREGA } from "components/loja/links.js";

function encontrarNaArvore(no, predicado) {
  if (!no || typeof no !== "object") return null;
  if (Array.isArray(no)) {
    for (const item of no) {
      const achado = encontrarNaArvore(item, predicado);
      if (achado) return achado;
    }
    return null;
  }
  if (predicado(no)) return no;
  return encontrarNaArvore(no.props?.children, predicado);
}

describe("Política de Trocas, Devoluções e Reembolsos (/devolucao)", () => {
  test("PaginaDeDevolucao configura Moldura indexável em /devolucao e inclui PoliticaDeDevolucao", () => {
    const arvore = PaginaDeDevolucao();
    const moldura = encontrarNaArvore(arvore, (no) => no.type === Moldura);

    expect(moldura).not.toBeNull();
    expect(moldura.props.caminho).toBe(LINK_DEVOLUCAO);
    expect(moldura.props.indexar).toBe(true);
    expect(moldura.props.titulo).toBe(
      "Política de Trocas, Devoluções e Reembolsos",
    );

    const politica = encontrarNaArvore(
      arvore,
      (no) => no.type === PoliticaDeDevolucao,
    );
    expect(politica).not.toBeNull();
  });

  test("PoliticaDeDevolucao renderiza todas as 11 seções oficiais com o e-mail padrão do site", () => {
    const html = renderToStaticMarkup(<PoliticaDeDevolucao />);

    expect(SECOES_DA_DEVOLUCAO).toHaveLength(11);
    SECOES_DA_DEVOLUCAO.forEach((secao) => {
      expect(html).toContain(`href="#${secao.id}"`);
      expect(html).toContain(`id="${secao.id}"`);
      expect(html).toContain(secao.titulo);
    });

    expect(html).toContain("artigo 49 da Lei nº 8.078/1990");
    expect(html).toContain("7 (sete) dias corridos");
    expect(html).toContain("artigo 26 do Código de Defesa do Consumidor");
    expect(html).toContain("90 (noventa) dias");
    expect(html).toContain("5 (cinco) dias úteis");
    expect(html).toContain("10 (dez) dias úteis");
    expect(html).toContain("segunda a sexta-feira, das 9h às 16h (dias úteis)");
    expect(html).toContain("1280 × 720 pixels");
    expect(html).toContain("artigos 18, 26, 35, 49");
    expect(html).toContain("contato@superpista.com");
    expect(html).not.toContain("superpista.brinquedos@gmail.com");
    expect(html).not.toMatch(/whatsapp/i);
    expect(html).not.toContain("PERSONALIDOS");
  });

  test("ResumoDeDevolucao apresenta as regras resumidas e links para /devolucao e /entrega", () => {
    const htmlLoja = renderToStaticMarkup(<ResumoDeDevolucao />);
    expect(htmlLoja).toContain('href="/devolucao"');
    expect(htmlLoja).toContain('href="/entrega"');
    expect(htmlLoja).toContain("90 dias");
    expect(htmlLoja).toContain("7 dias corridos");
    expect(htmlLoja).toContain("contato@superpista.com");
    expect(htmlLoja).not.toContain('target="_blank"');

    const htmlLanding = renderToStaticMarkup(<ResumoDeDevolucao novaAba />);
    expect(htmlLanding).toContain('href="/devolucao"');
    expect(htmlLanding).toContain('target="_blank"');
    expect(htmlLanding).toContain(`href="${LINK_ENTREGA}"`);
  });

  test("Rodape inclui o link para /devolucao na coluna de ajuda", () => {
    const html = renderToStaticMarkup(<Rodape />);

    expect(html).toContain(`href="${LINK_DEVOLUCAO}"`);
    expect(html).toContain("Política de trocas e devoluções");
  });
});
