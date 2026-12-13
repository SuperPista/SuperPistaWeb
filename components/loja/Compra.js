import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import landing from "components/landing/landing.module.css";
import estilos from "components/loja/loja.module.css";
import Preco from "components/loja/Preco.js";
import Quantidade from "components/loja/Quantidade.js";
import useSacola from "components/loja/useSacola.js";
import { formatarReais } from "components/loja/dinheiro.js";
import { nomeNaPeca } from "components/loja/sacola.js";
import {
  KITS,
  SLUG_DO_TABULEIRO,
  combinacaoDeTabuleiros,
  produtoPorSlug,
} from "components/loja/catalogo.js";
import { LINK_SACOLA, linkDoProduto } from "components/loja/links.js";
import CampoDoNome from "components/nome/CampoDoNome.js";
import Medalhao from "components/nome/Medalhao.js";
import { artigoDoNome } from "components/nome/artigo.js";
import useNomeDaCrianca, {
  NOME_DE_EXEMPLO,
} from "components/nome/useNomeDaCrianca.js";
import AvisoDoApp from "components/loja/AvisoDoApp.js";

function criarUnidade(tabuleiros, primeira = null) {
  return {
    boards: tabuleiros.map((_, indice) =>
      indice === 0 && primeira
        ? {
            nome: primeira.nome,
            artigoEscolhido: primeira.artigoEscolhido ?? null,
          }
        : { nome: "", artigoEscolhido: null },
    ),
  };
}

function sincronizarUnidades(anteriores, total, tabuleiros, primeira = null) {
  const resultado = [];

  for (let i = 0; i < total; i += 1) {
    resultado.push(
      i < anteriores.length
        ? anteriores[i]
        : criarUnidade(tabuleiros, i === 0 ? primeira : null),
    );
  }

  return resultado;
}

function artigoDaEntrada(entrada) {
  return (
    entrada.artigoEscolhido ?? artigoDoNome(entrada.nome || NOME_DE_EXEMPLO)
  );
}

function mensagemNoCarrinho({ quantidade, produto, peca }) {
  if (!produto.aceitaNome) {
    return `${quantidade} × ${produto.nome}.`;
  }

  return peca
    ? `${quantidade} × ${produto.nome}, com o nome ${peca}.`
    : `${quantidade} × ${produto.nome}, sem nome na peça.`;
}

// A coluna da compra na página do produto: nome, preço, o aplicativo quando o
// produto vem com ele, o nome da criança quando o produto aceita (inclusive
// com múltiplos nomes para várias unidades ou combos), a quantidade e o botão.
// O que ainda não está à venda fica sem compra: nos kits já exibe preço e
// condições previstas da descrição, junto do aviso de breve lançamento.
function Compra({ produto, compacto = false, destinoCondicoes = null }) {
  const { nome, artigo, mudarNome, escolherArtigo } = useNomeDaCrianca();
  const adicionar = useSacola((estado) => estado.adicionar);
  const [quantidade, setQuantidade] = useState(1);
  const [nomesDiferentes, setNomesDiferentes] = useState(false);
  const [unidades, setUnidades] = useState([]);
  const [idCombinacao, setIdCombinacao] = useState(
    produto.combinacoesTabuleiros?.[0]?.id ?? null,
  );
  const [colocado, setColocado] = useState(null);

  const combinacaoAtiva = combinacaoDeTabuleiros(produto, idCombinacao);
  const tabuleiros =
    combinacaoAtiva?.tabuleiros ??
    (Array.isArray(produto.tabuleiros) && produto.tabuleiros.length > 0
      ? produto.tabuleiros
      : [null]);
  const multiTabuleiro = tabuleiros.length > 1;
  const mostrarListaMultipla = multiTabuleiro || nomesDiferentes;
  const mostrarPrecoEmBreve =
    produto.emBreve && produto.colecao === KITS && Boolean(produto.preco);

  function aoMudarQuantidade(novaQuantidade) {
    setQuantidade(novaQuantidade);
    if (!multiTabuleiro && novaQuantidade <= 1) {
      setNomesDiferentes(false);
    }
    if (nomesDiferentes) {
      setUnidades((atuais) =>
        sincronizarUnidades(atuais, novaQuantidade, tabuleiros, {
          nome,
          artigoEscolhido: nome ? artigo : null,
        }),
      );
    }
  }

  function aoAlternarNomesDiferentes(ativo) {
    if (ativo) {
      const alvo = Math.max(quantidade, 2);
      setNomesDiferentes(true);
      setQuantidade(alvo);
      setUnidades((atuais) =>
        sincronizarUnidades(atuais, alvo, tabuleiros, {
          nome,
          artigoEscolhido: nome ? artigo : null,
        }),
      );
      return;
    }

    setNomesDiferentes(false);
  }

  function atualizarEntrada(indiceUnidade, indiceTabuleiro, mudancas) {
    setUnidades((atuais) => {
      const base = sincronizarUnidades(
        atuais,
        nomesDiferentes ? quantidade : 1,
        tabuleiros,
        { nome, artigoEscolhido: nome ? artigo : null },
      );

      return base.map((unidade, i) => {
        if (i !== indiceUnidade) return unidade;
        return {
          ...unidade,
          boards: unidade.boards.map((board, j) =>
            j === indiceTabuleiro ? { ...board, ...mudancas } : board,
          ),
        };
      });
    });
  }

  function colocarNaSacola() {
    if (!produto.aceitaNome) {
      adicionar({ slug: produto.slug, quantidade, nome: "", artigo: "" });
      setColocado(`${quantidade} × ${produto.nome}.`);
      setQuantidade(1);
      return;
    }

    if (multiTabuleiro) {
      const lista = nomesDiferentes
        ? sincronizarUnidades(unidades, quantidade, tabuleiros)
        : sincronizarUnidades(unidades, 1, tabuleiros);

      const resumos = lista.map((unidade) => {
        const nomes = unidade.boards.map((board) => ({
          nome: board.nome,
          artigo: board.nome === "" ? "" : artigoDaEntrada(board),
        }));

        adicionar({
          slug: produto.slug,
          quantidade: nomesDiferentes ? 1 : quantidade,
          nomes,
          combinacao: combinacaoAtiva?.id ?? null,
        });

        return (
          nomeNaPeca({
            nomes,
            produto,
            combinacao: combinacaoAtiva?.id ?? null,
          }) || "sem nome na peça"
        );
      });

      setColocado(`${quantidade} × ${produto.nome} (${resumos.join(" · ")}).`);
      setQuantidade(1);
      setNomesDiferentes(false);
      setUnidades([]);
      return;
    }

    if (nomesDiferentes && quantidade > 1) {
      const lista = sincronizarUnidades(unidades, quantidade, tabuleiros, {
        nome,
        artigoEscolhido: nome ? artigo : null,
      });

      const resumos = lista.map((unidade) => {
        const [entrada] = unidade.boards;
        const artigoUnidade =
          entrada.nome === "" ? "" : artigoDaEntrada(entrada);

        adicionar({
          slug: produto.slug,
          quantidade: 1,
          nome: entrada.nome,
          artigo: artigoUnidade,
        });

        return (
          nomeNaPeca({ nome: entrada.nome, artigo: artigoUnidade }) ||
          "sem nome na peça"
        );
      });

      setColocado(`${quantidade} × ${produto.nome} (${resumos.join(", ")}).`);
      setQuantidade(1);
      setNomesDiferentes(false);
      setUnidades([]);
      return;
    }

    const linha = {
      slug: produto.slug,
      quantidade,
      nome,
      artigo,
    };
    const peca = nomeNaPeca(linha);

    adicionar(linha);
    setColocado(mensagemNoCarrinho({ quantidade, produto, peca }));
    setQuantidade(1);
  }

  const unidadesAtivas = mostrarListaMultipla
    ? sincronizarUnidades(
        unidades,
        nomesDiferentes ? quantidade : 1,
        tabuleiros,
        { nome, artigoEscolhido: nome ? artigo : null },
      )
    : [];
  const temCoresRepetidas = new Set(tabuleiros).size < tabuleiros.length;

  return (
    <div className={estilos.compra}>
      {!compacto && (
        <>
          <h2 className={estilos.produtoTitulo}>{produto.nome}</h2>
          {produto.resumo && (
            <p className={estilos.compraResumo}>{produto.resumo}</p>
          )}
        </>
      )}

      {(!produto.emBreve || mostrarPrecoEmBreve) && (
        <div className={estilos.precoBloco}>
          <Preco produto={produto} grande />
          {produto.economia && (
            <p className={`${estilos.economiaSelo} ${landing.dado}`}>
              Economize {formatarReais(produto.economia)}
            </p>
          )}
        </div>
      )}

      {produto.emBreve && <EmBreve produto={produto} />}

      {produto.comAplicativo && !compacto && (
        <a className={estilos.appDestaque} href="#aplicativo">
          <span className={estilos.appDestaqueFoto}>
            <Image
              className={estilos.cobrir}
              src="/home/app-semaforo-poster.webp"
              alt=""
              fill
              sizes="110px"
            />
          </span>
          <span className={estilos.appDestaqueTexto}>
            <strong>Vem com o aplicativo de Realidade Aumentada</strong>
            <span>
              Disponível no momento apenas para Android na Google Play Store
              (versão para Apple em breve). Ative em até 2 aparelhos permanentes
              com o código do pedido; funciona offline após ativado e outros
              aparelhos Android podem testar grátis por 3 dias.
            </span>
            <span className={estilos.appDestaqueLink}>Ver como funciona</span>
          </span>
        </a>
      )}

      {produto.comAplicativo && <AvisoDoApp variante="amarelo" compacto />}

      {produto.aceitaNome && !produto.emBreve && (
        <div className={estilos.nomeCaixa}>
          <div>
            <h2 className={estilos.nomeCaixaTitulo}>
              Quer o nome da criança na cidade?
            </h2>
            <p className={estilos.nomeCaixaTexto}>
              É opcional e não custa nada. Sem nome, a peça vem só com a marca
              Super Pista.
            </p>
          </div>

          {Array.isArray(produto.combinacoesTabuleiros) && (
            <fieldset className={estilos.combinacaoGrupo}>
              <legend className={estilos.combinacaoLegenda}>
                Combinação dos tabuleiros do kit
              </legend>
              <div className={estilos.combinacaoOpcoes}>
                {produto.combinacoesTabuleiros.map((opcao) => (
                  <label className={estilos.combinacaoOpcao} key={opcao.id}>
                    <input
                      type="radio"
                      name={`${produto.slug}-combinacao`}
                      value={opcao.id}
                      checked={combinacaoAtiva?.id === opcao.id}
                      onChange={() => setIdCombinacao(opcao.id)}
                    />
                    <span>{opcao.rotulo}</span>
                  </label>
                ))}
              </div>
            </fieldset>
          )}

          {!mostrarListaMultipla ? (
            <>
              <div className={estilos.nomeCampo}>
                <CampoDoNome
                  nome={nome}
                  artigo={artigo}
                  aoMudar={mudarNome}
                  aoEscolherArtigo={escolherArtigo}
                />
              </div>
              <div className={estilos.nomePrevia}>
                <Medalhao nome={nome} artigo={artigo} />
              </div>
            </>
          ) : (
            <div className={estilos.nomeLista}>
              {unidadesAtivas.map((unidade, indiceUnidade) =>
                unidade.boards.map((entrada, indiceTabuleiro) => {
                  const cor = tabuleiros[indiceTabuleiro];
                  const partesRotulo = [];
                  if (unidadesAtivas.length > 1) {
                    partesRotulo.push(`Unidade ${indiceUnidade + 1}`);
                  }
                  if (cor && multiTabuleiro) {
                    partesRotulo.push(
                      temCoresRepetidas
                        ? `Tabuleiro ${indiceTabuleiro + 1} (${cor})`
                        : `Tabuleiro ${cor}`,
                    );
                  }
                  const rotulo =
                    partesRotulo.length > 0
                      ? `Nome — ${partesRotulo.join(" · ")}`
                      : "Nome da criança";
                  const artigoAtual = artigoDaEntrada(entrada);

                  return (
                    <div
                      className={estilos.nomeUnidade}
                      key={`${indiceUnidade}-${indiceTabuleiro}-${cor ?? ""}`}
                    >
                      <div className={estilos.nomeCampo}>
                        <CampoDoNome
                          rotulo={rotulo}
                          nome={entrada.nome}
                          artigo={artigoAtual}
                          aoMudar={(novoNome) =>
                            atualizarEntrada(indiceUnidade, indiceTabuleiro, {
                              nome: novoNome,
                              artigoEscolhido:
                                novoNome === ""
                                  ? null
                                  : entrada.artigoEscolhido,
                            })
                          }
                          aoEscolherArtigo={(novoArtigo) =>
                            atualizarEntrada(indiceUnidade, indiceTabuleiro, {
                              artigoEscolhido: novoArtigo,
                            })
                          }
                        />
                      </div>
                      <div className={estilos.nomeUnidadePrevia}>
                        <Medalhao nome={entrada.nome} artigo={artigoAtual} />
                      </div>
                    </div>
                  );
                }),
              )}
            </div>
          )}

          {destinoCondicoes && (
            <div className={estilos.condicoesAtalho}>
              <a className={estilos.botaoCondicoes} href={destinoCondicoes}>
                Veja as condições
              </a>
            </div>
          )}

          <label className={estilos.nomeOpcao}>
            <input
              type="checkbox"
              checked={nomesDiferentes}
              onChange={(evento) =>
                aoAlternarNomesDiferentes(evento.target.checked)
              }
            />
            <span>Escolher nomes diferentes para cada unidade</span>
          </label>
        </div>
      )}

      {!produto.emBreve && (
        <div className={estilos.compraAcao}>
          <div className={estilos.compraLinha}>
            <Quantidade valor={quantidade} aoMudar={aoMudarQuantidade} />
            <button
              className={landing.botao}
              type="button"
              onClick={colocarNaSacola}
            >
              Colocar no carrinho
            </button>
          </div>

          {/* a região existe desde o começo, para o leitor de tela anunciar o
              que entra nela */}
          <div role="status">
            {colocado && (
              <div className={estilos.naSacola}>
                <p>Está no carrinho: {colocado}</p>
                <Link href={LINK_SACOLA}>Ver o carrinho</Link>
              </div>
            )}
          </div>
        </div>
      )}

      {produto.garantias && !compacto && (
        <ul className={`${estilos.garantias} ${landing.dado}`}>
          {produto.garantias.map((garantia) => (
            <li key={garantia}>{garantia}</li>
          ))}
        </ul>
      )}
    </div>
  );
}

function EmBreve({ produto }) {
  const tabuleiro = produtoPorSlug(SLUG_DO_TABULEIRO);
  const lancamento = produto?.avisoLancamento;

  if (lancamento) {
    const corTema = produto.cor?.tinta;

    return (
      <div
        className={estilos.emBreveLancamento}
        style={corTema ? { "--cor-tema": corTema } : undefined}
      >
        <div className={estilos.emBreveLancamentoCabeca}>
          <p className={estilos.emBreveLancamentoTitulo}>{lancamento.titulo}</p>
          <p className={estilos.emBreveLancamentoTexto}>{lancamento.texto}</p>
        </div>

        {Array.isArray(produto.combinacoesTabuleiros) && (
          <div className={estilos.combinacaoPrevista}>
            <p className={estilos.combinacaoPrevistaTitulo}>
              Combinações de tabuleiros disponíveis neste kit:
            </p>
            <ul>
              {produto.combinacoesTabuleiros.map((opcao) => (
                <li key={opcao.id}>{opcao.rotulo}</li>
              ))}
            </ul>
            <p className={estilos.combinacaoPrevistaNota}>
              Você pode personalizar nomes diferentes para cada tabuleiro sem
              custo adicional.
            </p>
          </div>
        )}

        <div className={estilos.emBreveAtencao} role="note">
          <p>
            <strong>{lancamento.atencaoTitulo}</strong>{" "}
            {lancamento.atencaoTexto}
          </p>
        </div>

        <div className={estilos.emBreveRodape}>
          <span>
            Este produto ainda não está à venda (em breve por Pix, boleto ou
            cartão em até 12x).
          </span>
          <Link href={linkDoProduto(tabuleiro.slug)}>
            Ver o {tabuleiro.nomeCurto}
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className={estilos.emBreve}>
      <p>Em breve na loja: este produto ainda não está à venda.</p>
      <Link href={linkDoProduto(tabuleiro.slug)}>
        Ver o {tabuleiro.nomeCurto}
      </Link>
    </div>
  );
}

export {
  criarUnidade,
  sincronizarUnidades,
  artigoDaEntrada,
  mensagemNoCarrinho,
};
export default Compra;
