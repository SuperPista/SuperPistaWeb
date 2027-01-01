import fs from "node:fs";
import path from "node:path";
import { renderToStaticMarkup } from "react-dom/server";
import LandingDoTabuleiro from "pages/tabuleiro/index.js";
import Personalizacao from "components/landing/Personalizacao.js";
import Oferta from "components/landing/Oferta.js";
import DetalhesRetrateis, {
  abasDoTabuleiro,
} from "components/landing/DetalhesRetrateis.js";
import ComoFunciona from "components/landing/ComoFunciona.js";
import Vantagens from "components/home/Vantagens.js";
import {
  AVISO_ENCARGOS_PARCELAMENTO,
  totalParcelado,
} from "components/loja/Preco.js";
import { formatarReais } from "components/loja/dinheiro.js";
import { SLUG_DO_TABULEIRO, produtoPorSlug } from "components/loja/catalogo.js";

jest.mock("next/router", () => ({
  useRouter: () => ({
    pathname: "/tabuleiro",
    isReady: true,
    query: {},
    events: { on: jest.fn(), off: jest.fn() },
    push: jest.fn(),
    replace: jest.fn(),
  }),
}));

describe("Ajustes da Landing A (/tabuleiro) e orientações da conta", () => {
  test("Personalizacao exibe 2 vídeos de meninos, botão Veja as condições e botão grande", () => {
    const html = renderToStaticMarkup(<Personalizacao />);

    expect(html).toContain("/home/nome-sandrinho.mp4");
    expect(html).toContain("/landing/nome-celinha.mp4");
    expect(html).toContain("/home/nome-rafinha.mp4");
    expect(html).toContain('href="#aba-nome-da-crianca"');
    expect(html).toContain("Veja as condições");
    expect(html).toContain("Quero esse nome na cidade");
    expect(html).toContain("faixaNomesCartaoUnico");
    expect(html).toContain("faixaNomesPreviaUnica");

    [
      "/home/nome-sandrinho.mp4",
      "/home/nome-sandrinho-poster.webp",
      "/landing/nome-celinha.mp4",
      "/landing/nome-celinha-poster.webp",
      "/home/nome-rafinha.mp4",
      "/home/nome-rafinha-poster.webp",
    ].forEach((relativo) => {
      expect(fs.existsSync(path.join(process.cwd(), "public", relativo))).toBe(
        true,
      );
    });
  });

  test("Oferta renderiza a galeria completa e os avisos legais de parcelamento", () => {
    const tabuleiro = produtoPorSlug(SLUG_DO_TABULEIRO);
    const html = renderToStaticMarkup(<Oferta />);

    expect(html).toContain(`Foto 1 de ${tabuleiro.fotos.length}`);
    expect(html).toContain(
      `Foto ${tabuleiro.fotos.length} de ${tabuleiro.fotos.length}`,
    );
    expect(html).toContain(
      `Valor total parcelado ${formatarReais(totalParcelado(tabuleiro.parcelas))}`,
    );
    expect(html).toContain(AVISO_ENCARGOS_PARCELAMENTO);
    expect(html).toContain('href="/devolucao"');
    expect(html).toContain("Política de trocas e devoluções");
  });

  test("DetalhesRetrateis traz as 7 abas recolhidas por padrão com o conteúdo completo", () => {
    const abas = abasDoTabuleiro();
    expect(abas.map((aba) => aba.titulo)).toEqual([
      "Montagem e medidas",
      "Nome da criança",
      "A cidade vermelha",
      "Aplicativo 3D",
      "Devolução",
      "Entrega",
      "Manual completo",
    ]);

    const html = renderToStaticMarkup(<DetalhesRetrateis />);
    expect(html.match(/aria-expanded="false"/g)).toHaveLength(7);
    expect(html).toContain("38 × 38 cm");
    expect(html).toContain("com ou sem acento");
    expect(html).toContain("Estádio");
    expect(html).toContain("7 dias corridos");
    expect(html).toContain("12 horas do dia útil");
    expect(html).toContain("fuso horário de Brasília");
    expect(html).toContain('href="/entrega"');
    expect(html).toContain('href="/manual"');
    expect(html).toContain("veja os exemplos abaixo");
    expect(html).toContain('href="/loja/descricao/tabuleiro-vermelho-3.jpg"');
    expect(html).toContain("Sayuri e Murilo com poucas letras");
    expect(html).toContain("Ampliar imagem");
    expect(
      fs.existsSync(
        path.join(
          process.cwd(),
          "public",
          "/loja/descricao/tabuleiro-vermelho-3.jpg",
        ),
      ),
    ).toBe(true);

    const abaDevolucao = abas.find((aba) => aba.id === "devolucao");
    const htmlDevolucao = renderToStaticMarkup(abaDevolucao.conteudo);
    expect(htmlDevolucao).toContain('href="/devolucao"');
    expect(htmlDevolucao).toContain('href="/entrega"');
    expect(htmlDevolucao).toContain('target="_blank"');
    expect(htmlDevolucao).toContain(
      "Política de Trocas, Devoluções e Reembolsos",
    );
    expect(htmlDevolucao).toContain("Política de Entrega e Prazo de Envio");

    const htmlComAbaSolicitada = renderToStaticMarkup(
      <DetalhesRetrateis
        abaSolicitada={{ id: "nome-da-crianca", versao: 1 }}
      />,
    );
    expect(htmlComAbaSolicitada.match(/aria-expanded="true"/g)).toHaveLength(1);
    expect(htmlComAbaSolicitada.match(/aria-expanded="false"/g)).toHaveLength(
      6,
    );
  });

  test("LandingDoTabuleiro mantém ComoFunciona, Personalizacao, DetalhesRetrateis e Oferta sem rodapé do site", () => {
    const html = renderToStaticMarkup(<LandingDoTabuleiro />);

    expect(html).toContain("Encaixe as quatro peças");
    expect(html).toContain("Antigamente as crianças brincavam assim.");
    expect(html).toContain("Hoje as crianças brincam assim.");
    expect(html).toContain("Todos os detalhes do produto");
    expect(html).toContain("Quero ver essa cara em casa");
    expect(html).not.toContain("<footer");
    expect(html).toContain("Montar é rápido. Brincar leva a tarde toda.");

    const htmlComo = renderToStaticMarkup(<ComoFunciona />);
    expect(htmlComo).toContain(
      "loja de aplicativos indicada na aba Aplicativo 3D",
    );

    const htmlVantagens = renderToStaticMarkup(<Vantagens />);
    const htmlOferta = renderToStaticMarkup(<Oferta />);
    expect(html.toLowerCase()).not.toContain("frete grátis");
    expect(htmlVantagens.toLowerCase()).not.toContain("frete grátis");
    expect(htmlOferta.toLowerCase()).not.toContain("frete grátis");
  });
});
