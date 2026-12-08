import {
  FRETE,
  combinacaoDeTabuleiros,
  produtoPorSlug,
} from "components/loja/catalogo.js";

// As contas da sacola, sem estado: quem guarda as linhas é o useSacola.
//
// Cada linha é um produto com a quantidade e, quando o produto aceita, o nome
// que vai impresso nele. Dois tabuleiros com nomes diferentes são duas linhas,
// porque são duas peças diferentes para produzir.
export const LIMITE_POR_LINHA = 10;

function limparEntrada({ nome = "", artigo = "" }) {
  const limpo = typeof nome === "string" ? nome.trim() : "";

  return {
    nome: limpo,
    artigo: limpo === "" ? "" : artigo,
  };
}

function chaveDosNomes(nomes) {
  return nomes
    .map((entrada) =>
      entrada.nome ? `${entrada.artigo}:${entrada.nome.toUpperCase()}` : "",
    )
    .join("|");
}

// O nome sai impresso em maiúsculas, então "ana" e "Ana" são a mesma linha.
export function chaveDaLinha({
  slug,
  nome = "",
  artigo = "",
  nomes,
  combinacao = null,
}) {
  const sufixoCombinacao = combinacao ? `:${combinacao}` : "";

  if (Array.isArray(nomes)) {
    const limpos = nomes.map(limparEntrada);

    return limpos.some((entrada) => entrada.nome !== "")
      ? `${slug}${sufixoCombinacao}:${chaveDosNomes(limpos)}`
      : `${slug}${sufixoCombinacao}`;
  }

  return nome === ""
    ? `${slug}${sufixoCombinacao}`
    : `${slug}${sufixoCombinacao}:${artigo}:${nome.toUpperCase()}`;
}

function limitar(quantidade) {
  const inteira = Math.trunc(quantidade) || 1;

  return Math.min(Math.max(inteira, 1), LIMITE_POR_LINHA);
}

export function adicionarLinha(
  linhas,
  { slug, quantidade = 1, nome = "", artigo = "", nomes, combinacao = null },
) {
  const nomesLimpos = Array.isArray(nomes) ? nomes.map(limparEntrada) : null;
  const temNomesMultiplos = nomesLimpos?.some((entrada) => entrada.nome !== "");
  const extraCombinacao = combinacao ? { combinacao } : {};

  // sem nome não há "da" ou "do" para guardar
  const nova = temNomesMultiplos
    ? {
        slug,
        quantidade: limitar(quantidade),
        nome: "",
        artigo: "",
        nomes: nomesLimpos,
        ...extraCombinacao,
      }
    : {
        slug,
        quantidade: limitar(quantidade),
        nome,
        artigo: nome === "" ? "" : artigo,
        ...extraCombinacao,
      };
  const chave = chaveDaLinha(nova);

  if (!linhas.some((linha) => chaveDaLinha(linha) === chave)) {
    return [...linhas, nova];
  }

  return linhas.map((linha) =>
    chaveDaLinha(linha) === chave
      ? { ...linha, quantidade: limitar(linha.quantidade + nova.quantidade) }
      : linha,
  );
}

export function mudarQuantidadeDaLinha(linhas, chave, quantidade) {
  return linhas.map((linha) =>
    chaveDaLinha(linha) === chave
      ? { ...linha, quantidade: limitar(quantidade) }
      : linha,
  );
}

export function removerLinha(linhas, chave) {
  return linhas.filter((linha) => chaveDaLinha(linha) !== chave);
}

// O que as telas mostram: cada linha com o seu produto e o seu valor, e os
// totais. A sacola fica guardada no navegador por dias, então uma linha pode
// apontar para um produto que já saiu do catálogo ou que deixou de estar à
// venda: essa linha é ignorada.
export function resumirSacola(linhas) {
  const itens = linhas.flatMap((linha) => {
    const produto = produtoPorSlug(linha.slug);

    if (!produto || produto.emBreve) {
      return [];
    }

    return [
      {
        ...linha,
        chave: chaveDaLinha(linha),
        produto,
        valor: produto.preco * linha.quantidade,
      },
    ];
  });

  const subtotal = itens.reduce((soma, item) => soma + item.valor, 0);

  return {
    itens,
    quantidade: itens.reduce((soma, item) => soma + item.quantidade, 0),
    subtotal,
    frete: FRETE,
    total: subtotal + FRETE,
    vazia: itens.length === 0,
  };
}

// "da CELINHA", do jeito que sai no círculo da peça, ou null sem nome. Quando
// o produto tem mais de um tabuleiro (combo), junta os nomes de cada cor.
export function nomeNaPeca({
  nome,
  artigo,
  nomes,
  slug,
  produto,
  combinacao = null,
}) {
  if (Array.isArray(nomes)) {
    const limpos = nomes.map(limparEntrada);

    if (!limpos.some((entrada) => entrada.nome !== "")) {
      return null;
    }

    const origem = produto ?? produtoPorSlug(slug);
    const tabuleiros =
      combinacaoDeTabuleiros(origem, combinacao)?.tabuleiros ??
      origem?.tabuleiros ??
      [];
    const temCoresRepetidas = new Set(tabuleiros).size < tabuleiros.length;

    return limpos
      .map((entrada, indice) => {
        const formatado = entrada.nome
          ? `${entrada.artigo} ${entrada.nome}`.trim().toUpperCase()
          : "SEM NOME";
        const cor = tabuleiros[indice];

        if (!cor) return formatado;
        return temCoresRepetidas
          ? `${cor} ${indice + 1}: ${formatado}`
          : `${cor}: ${formatado}`;
      })
      .join(" · ");
  }

  return nome ? `${artigo} ${nome}`.trim().toUpperCase() : null;
}
