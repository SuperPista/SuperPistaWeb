import { createContext, useContext, useState } from "react";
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
import CampoDoNome, { RegrasDoNome } from "components/nome/CampoDoNome.js";
import Medalhao from "components/nome/Medalhao.js";
import { artigoDoNome } from "components/nome/artigo.js";
import useNomeDaCrianca, {
  NOME_DE_EXEMPLO,
} from "components/nome/useNomeDaCrianca.js";
import AvisoDoApp from "components/loja/AvisoDoApp.js";
import AvisoLojaPausada from "components/loja/AvisoLojaPausada.js";
import useLojaPausada, {
  ROTULO_VENDAS_PAUSADAS,
} from "components/loja/useLojaPausada.js";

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

function rotuloDoTabuleiro({
  indiceUnidade,
  totalUnidades,
  indiceTabuleiro,
  cor,
  multiTabuleiro,
  temCoresRepetidas,
}) {
  const partesRotulo = [];

  if (totalUnidades > 1) {
    partesRotulo.push(`Unidade ${indiceUnidade + 1}`);
  }

  if (cor && multiTabuleiro) {
    partesRotulo.push(
      temCoresRepetidas
        ? `Tabuleiro ${indiceTabuleiro + 1} (${cor})`
        : `Tabuleiro ${cor}`,
    );
  }

  return partesRotulo.length > 0
    ? `Nome — ${partesRotulo.join(" · ")}`
    : "Nome da criança";
}

function useCompraDoProduto(produto) {
  const { nome, artigo, mudarNome, escolherArtigo } = useNomeDaCrianca();
  const adicionar = useSacola((estado) => estado.adicionar);
  const { vendasPausadas } = useLojaPausada();
  const [quantidade, setQuantidade] = useState(1);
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
  const corTema = produto.cor?.nome?.toLowerCase() ?? "vermelho";

  function aoMudarQuantidade(novaQuantidade) {
    setQuantidade(novaQuantidade);
  }

  function atualizarEntrada(indiceUnidade, indiceTabuleiro, mudancas) {
    setUnidades((atuais) => {
      const base = sincronizarUnidades(atuais, 1, tabuleiros, {
        nome,
        artigoEscolhido: nome ? artigo : null,
      });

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
    if (vendasPausadas) return;

    if (!produto.aceitaNome) {
      adicionar({ slug: produto.slug, quantidade, nome: "", artigo: "" });
      setColocado(mensagemNoCarrinho({ quantidade, produto, peca: null }));
      setQuantidade(1);
      return;
    }

    if (multiTabuleiro) {
      const lista = sincronizarUnidades(unidades, 1, tabuleiros, {
        nome,
        artigoEscolhido: nome ? artigo : null,
      });

      const resumos = lista.map((unidade) => {
        const nomes = unidade.boards.map((board) => ({
          nome: board.nome,
          artigo: board.nome === "" ? "" : artigoDaEntrada(board),
        }));

        adicionar({
          slug: produto.slug,
          quantidade,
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

  const unidadesAtivas = multiTabuleiro
    ? sincronizarUnidades(unidades, 1, tabuleiros, {
        nome,
        artigoEscolhido: nome ? artigo : null,
      })
    : [];
  const temCoresRepetidas = new Set(tabuleiros).size < tabuleiros.length;

  return {
    nome,
    artigo,
    mudarNome,
    escolherArtigo,
    quantidade,
    aoMudarQuantidade,
    combinacaoAtiva,
    setIdCombinacao,
    tabuleiros,
    multiTabuleiro,
    corTema,
    unidadesAtivas,
    temCoresRepetidas,
    atualizarEntrada,
    colocado,
    colocarNaSacola,
    vendasPausadas,
  };
}

function CombinacaoSelector({ produto, combinacaoAtiva, aoSelecionar }) {
  if (!Array.isArray(produto.combinacoesTabuleiros)) {
    return null;
  }

  return (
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
              onChange={() => aoSelecionar(opcao.id)}
            />
            <span>{opcao.rotulo}</span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}

function AcaoDeCompra({ estado, escuro = false }) {
  return (
    <div className={estilos.compraAcao}>
      {estado.vendasPausadas && (
        <AvisoLojaPausada
          variante={escuro ? "escuro" : "claro"}
          compacto
          className={estilos.compraAviso}
        />
      )}
      <div className={estilos.compraLinha}>
        <Quantidade
          valor={estado.quantidade}
          aoMudar={estado.aoMudarQuantidade}
          desabilitado={estado.vendasPausadas}
        />
        <button
          className={landing.botao}
          type="button"
          disabled={estado.vendasPausadas}
          onClick={estado.colocarNaSacola}
        >
          {estado.vendasPausadas
            ? ROTULO_VENDAS_PAUSADAS
            : "Colocar no carrinho"}
        </button>
      </div>

      {/* a região existe desde o começo, para o leitor de tela anunciar o
          que entra nela */}
      <div role="status">
        {estado.colocado && (
          <div className={estilos.naSacola}>
            <p>Está no carrinho: {estado.colocado}</p>
            <Link href={LINK_SACOLA}>Ver o carrinho</Link>
          </div>
        )}
      </div>
    </div>
  );
}

function ListaMultiTabuleiro({
  estado,
  empilhado = false,
  classeGrade,
  classeCartao,
  classePrevia,
  classeCampo,
}) {
  return (
    <div className={classeGrade}>
      {estado.unidadesAtivas.map((unidade, indiceUnidade) =>
        unidade.boards.map((entrada, indiceTabuleiro) => {
          const cor = estado.tabuleiros[indiceTabuleiro];
          const rotulo = rotuloDoTabuleiro({
            indiceUnidade,
            totalUnidades: estado.unidadesAtivas.length,
            indiceTabuleiro,
            cor,
            multiTabuleiro: estado.multiTabuleiro,
            temCoresRepetidas: estado.temCoresRepetidas,
          });
          const artigoAtual = artigoDaEntrada(entrada);

          return (
            <div
              className={classeCartao}
              key={`${indiceUnidade}-${indiceTabuleiro}-${cor ?? ""}`}
            >
              <div className={classePrevia}>
                <Medalhao
                  nome={entrada.nome}
                  artigo={artigoAtual}
                  corTema={cor?.toLowerCase() ?? estado.corTema}
                />
              </div>
              <div className={classeCampo}>
                <CampoDoNome
                  rotulo={rotulo}
                  nome={entrada.nome}
                  artigo={artigoAtual}
                  mostrarRegras={false}
                  empilhado={empilhado}
                  aoMudar={(novoNome) =>
                    estado.atualizarEntrada(indiceUnidade, indiceTabuleiro, {
                      nome: novoNome,
                      artigoEscolhido:
                        novoNome === "" ? null : entrada.artigoEscolhido,
                    })
                  }
                  aoEscolherArtigo={(novoArtigo) =>
                    estado.atualizarEntrada(indiceUnidade, indiceTabuleiro, {
                      artigoEscolhido: novoArtigo,
                    })
                  }
                />
              </div>
            </div>
          );
        }),
      )}
    </div>
  );
}

const ContextoDaCompra = createContext(null);

function AreaDeCompra({ produto, children }) {
  const estado = useCompraDoProduto(produto);

  return (
    <ContextoDaCompra.Provider value={estado}>
      {children}
    </ContextoDaCompra.Provider>
  );
}

const NOTA_PADRAO_UNIDADE =
  "Para presentear crianças diferentes ou combinar temas, coloque este no carrinho e adicione o próximo em seguida — todos vão juntos no mesmo pedido.";

// Faixa em largura total da página do produto para personalizar e visualizar o
// nome da criança com amplitude e leitura nítida no medalhão.
function FaixaDosNomes({
  produto,
  id = "personalizar-nomes",
  destinoCondicoes = null,
  aoAbrirCondicoes = null,
  titulo = "Quer o nome da criança na cidade?",
  texto = "É opcional e não custa nada. Sem nome, a peça vem só com a marca Super Pista.",
  nota = NOTA_PADRAO_UNIDADE,
  classeSecao = "",
  acaoRodape = null,
  children = null,
  depoisContainer = null,
}) {
  const estadoContexto = useContext(ContextoDaCompra);
  const estadoInterno = useCompraDoProduto(produto);
  const estado = estadoContexto ?? estadoInterno;

  if (!produto.aceitaNome || produto.emBreve) {
    return null;
  }

  const classesSecao = classeSecao
    ? `${estilos.faixaNomes} ${classeSecao}`
    : estilos.faixaNomes;

  return (
    <section
      className={classesSecao}
      id={id}
      aria-labelledby="titulo-faixa-nomes"
    >
      <div className={landing.container}>
        <div className={estilos.faixaNomesCabeca}>
          <div>
            <h2 className={estilos.faixaNomesTitulo} id="titulo-faixa-nomes">
              {titulo}
            </h2>
            <p className={estilos.faixaNomesTexto}>{texto}</p>
          </div>
          {estado.multiTabuleiro && (
            <CombinacaoSelector
              produto={produto}
              combinacaoAtiva={estado.combinacaoAtiva}
              aoSelecionar={estado.setIdCombinacao}
            />
          )}
        </div>

        {estado.multiTabuleiro ? (
          <ListaMultiTabuleiro
            estado={estado}
            empilhado
            classeGrade={estilos.faixaNomesGrade}
            classeCartao={estilos.faixaNomesCartao}
            classePrevia={estilos.faixaNomesPrevia}
            classeCampo={estilos.faixaNomesCampo}
          />
        ) : (
          <div
            className={`${estilos.faixaNomesCartao} ${estilos.faixaNomesCartaoUnico}`}
          >
            <div
              className={`${estilos.faixaNomesPrevia} ${estilos.faixaNomesPreviaUnica}`}
            >
              <Medalhao
                nome={estado.nome}
                artigo={estado.artigo}
                corTema={estado.corTema}
              />
            </div>
            <div className={estilos.faixaNomesCampo}>
              <CampoDoNome
                nome={estado.nome}
                artigo={estado.artigo}
                mostrarRegras={false}
                aoMudar={estado.mudarNome}
                aoEscolherArtigo={estado.escolherArtigo}
              />
              {nota && <p className={estilos.faixaNomesNota}>{nota}</p>}
            </div>
          </div>
        )}

        <div className={estilos.faixaNomesRodape}>
          <div className={estilos.faixaNomesRodapeRegras}>
            <RegrasDoNome />
            {destinoCondicoes && (
              <div className={estilos.faixaNomesCondicoes}>
                <a
                  className={landing.botaoCondicoes}
                  href={destinoCondicoes}
                  onClick={() => aoAbrirCondicoes?.()}
                >
                  Veja as condições
                </a>
              </div>
            )}
          </div>
          <div className={estilos.faixaNomesRodapeAcao}>
            {acaoRodape ?? <AcaoDeCompra estado={estado} escuro />}
          </div>
        </div>

        {children}
      </div>

      {depoisContainer}
    </section>
  );
}

// A coluna da compra na página do produto: nome, preço, o aplicativo quando o
// produto vem com ele, a personalização (ou o atalho para a faixa dedicada) e o
// botão de compra. O que ainda não está à venda fica sem compra e exibe o aviso
// de breve lançamento.
function Compra({
  produto,
  compacto = false,
  destinoCondicoes = null,
  ocultarPersonalizacao = false,
}) {
  const estadoContexto = useContext(ContextoDaCompra);
  const estadoInterno = useCompraDoProduto(produto);
  const estado = estadoContexto ?? estadoInterno;
  const mostrarPrecoEmBreve =
    produto.emBreve && produto.colecao === KITS && Boolean(produto.preco);
  const mostrarPersonalizacaoAqui =
    produto.aceitaNome && !produto.emBreve && !ocultarPersonalizacao;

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
              Ative em até 2 aparelhos permanentes com o código do pedido;
              funciona offline após ativado e outros aparelhos compatíveis podem
              testar grátis por 3 dias. Consulte as plataformas na descrição do
              produto.
            </span>
            <span className={estilos.appDestaqueLink}>Ver como funciona</span>
          </span>
        </a>
      )}

      {produto.comAplicativo && <AvisoDoApp variante="amarelo" compacto />}

      {produto.aceitaNome && !produto.emBreve && ocultarPersonalizacao && (
        <a className={estilos.atalhoNomes} href="#personalizar-nomes">
          <span>
            {estado.multiTabuleiro
              ? "Personalizar nomes nos tabuleiros (grátis)"
              : "Personalizar nome da criança (grátis)"}
          </span>
          <span aria-hidden="true">↓</span>
        </a>
      )}

      {mostrarPersonalizacaoAqui && (
        <div className={estilos.nomeCaixa}>
          <div
            className={
              estado.multiTabuleiro ? estilos.nomeCaixaCabeca : undefined
            }
          >
            <h2 className={estilos.nomeCaixaTitulo}>
              Quer o nome da criança na cidade?
            </h2>
            <p className={estilos.nomeCaixaTexto}>
              É opcional e não custa nada. Sem nome, a peça vem só com a marca
              Super Pista.
            </p>
          </div>

          <CombinacaoSelector
            produto={produto}
            combinacaoAtiva={estado.combinacaoAtiva}
            aoSelecionar={estado.setIdCombinacao}
          />

          {!estado.multiTabuleiro ? (
            <>
              <div className={estilos.nomeCampo}>
                <CampoDoNome
                  nome={estado.nome}
                  artigo={estado.artigo}
                  aoMudar={estado.mudarNome}
                  aoEscolherArtigo={estado.escolherArtigo}
                />
              </div>
              <div className={estilos.nomePrevia}>
                <Medalhao
                  nome={estado.nome}
                  artigo={estado.artigo}
                  corTema={estado.corTema}
                />
              </div>
            </>
          ) : (
            <>
              <ListaMultiTabuleiro
                estado={estado}
                empilhado
                classeGrade={estilos.nomeLista}
                classeCartao={estilos.nomeUnidade}
                classePrevia={estilos.nomeUnidadePrevia}
                classeCampo={estilos.nomeUnidadeCampo}
              />
              <div className={estilos.nomeRegras}>
                <RegrasDoNome />
              </div>
            </>
          )}

          {destinoCondicoes && (
            <div className={estilos.condicoesAtalho}>
              <a className={landing.botaoCondicoes} href={destinoCondicoes}>
                Veja as condições
              </a>
            </div>
          )}

          {!estado.multiTabuleiro && (
            <p className={estilos.nomeCaixaNota}>
              Para presentear crianças diferentes ou combinar temas, coloque
              este no carrinho e adicione o próximo em seguida — todos vão
              juntos no mesmo pedido.
            </p>
          )}
        </div>
      )}

      {!produto.emBreve && <AcaoDeCompra estado={estado} />}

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
  AreaDeCompra,
  FaixaDosNomes,
};
export default Compra;
