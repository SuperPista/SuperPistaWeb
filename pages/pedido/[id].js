import Link from "next/link";
import { useRouter } from "next/router";
import { tabuleirosDoCodigo } from "components/loja/tabuleirosDoCodigo.js";

import landing from "components/landing/landing.module.css";
import home from "components/home/home.module.css";
import conta from "components/conta/conta.module.css";
import estilos from "components/loja/loja.module.css";
import Faixa from "components/landing/Faixa.js";
import Moldura from "components/conta/Moldura.js";
import Chegada from "components/conta/Chegada.js";
import Titulo from "components/conta/Titulo.js";
import Percurso from "components/loja/Percurso.js";
import Resumo from "components/loja/Resumo.js";
import AvisoDoApp from "components/loja/AvisoDoApp.js";
import AvisoLojaPausada from "components/loja/AvisoLojaPausada.js";
import useLojaPausada, {
  ROTULO_VENDAS_PAUSADAS,
} from "components/loja/useLojaPausada.js";
import { produtoPorSlug } from "components/loja/catalogo.js";
import usePedido, { ETAPAS_DO_PEDIDO } from "components/loja/usePedido.js";
import { LINK_ENTREGA, LINK_LOJA, LINK_MANUAL } from "components/loja/links.js";

// O que a pessoa precisa saber enquanto o pedido está em cada etapa.
const O_QUE_ACONTECE = [
  "O prazo de produção e envio começa após a confirmação do pagamento.",
  "Prazo de até 2 dias úteis para produção, separação, conferência e despacho (corte às 12h de dia útil, horário de Brasília; São Paulo - SP).",
  "As peças estão sendo preparadas e conferidas para despacho.",
  "O código de rastreamento foi enviado por e-mail.",
  "Boa brincadeira!",
];

const TITULO_DA_SITUACAO = {
  pending: "Falta pagar",
  paid: "Pedido feito",
  expired: "O prazo para pagar acabou",
  cancelled: "Pagamento cancelado",
  refunded: "Pedido reembolsado",
};

// O pedido que não vai para a produção troca o caminho por uma explicação.
const PEDIDO_PARADO = {
  expired:
    "O pagamento não chegou a tempo, e nada foi cobrado. Se ainda quiser os produtos, é só fazer um pedido novo.",
  cancelled:
    "O pagamento foi cancelado, e nada foi cobrado. Se ainda quiser os produtos, é só fazer um pedido novo.",
  refunded: "O valor foi devolvido pelo mesmo meio do pagamento.",
};

const DATA = new Intl.DateTimeFormat("pt-BR", {
  day: "numeric",
  month: "long",
  year: "numeric",
});

// A moldura das telas sem pedido para mostrar: procurando, não achou, falhou.
function TelaSemPedido({ titulo, children }) {
  return (
    <Moldura titulo={titulo} classe={estilos.pagina}>
      <section className={estilos.compraSecao}>
        <div className={landing.container}>
          <h1 className={estilos.tituloDaTela}>{titulo}</h1>
          {children}
        </div>
      </section>
      <Faixa />
    </Moldura>
  );
}

// A volta da AbacatePay e, depois, o lugar para acompanhar o pedido. Enquanto
// falta pagar, o botão de pagar fica aqui, e a página muda sozinha quando o
// pagamento é confirmado (components/loja/usePedido.js).
function Pedido() {
  const router = useRouter();
  const { vendasPausadas } = useLojaPausada();
  const { pedido, erro, carregando } = usePedido(
    router.isReady ? router.query.id : null,
  );

  if (!router.isReady || carregando) {
    return (
      <TelaSemPedido titulo="Pedido">
        <p className={estilos.espera} role="status">
          Procurando o pedido.
        </p>
      </TelaSemPedido>
    );
  }

  if (erro) {
    return (
      <TelaSemPedido titulo="Pedido">
        <div className={estilos.vazia} role="alert">
          <p>
            {erro.message} {erro.action}
          </p>
        </div>
      </TelaSemPedido>
    );
  }

  if (!pedido) {
    return (
      <TelaSemPedido titulo="Pedido não encontrado">
        <div className={estilos.vazia}>
          <p>
            Não achamos um pedido com esse endereço. Confira se o link está
            inteiro.
          </p>
          <Link className={landing.botao} href={LINK_LOJA}>
            Ver a loja
          </Link>
        </div>
      </TelaSemPedido>
    );
  }

  const { situacao, entrega, rastreio } = pedido;
  const pendente = situacao === "pending";
  const noCaminho = pedido.etapa !== null;
  const temRastreio =
    situacao === "paid" &&
    Boolean(rastreio?.codigo || rastreio?.url || rastreio?.transportadora);
  const temCodigos =
    Array.isArray(pedido.codigosAtivacao) && pedido.codigosAtivacao.length > 0;
  const temAplicativo =
    temCodigos ||
    pedido.itens.some((item) => produtoPorSlug(item.slug)?.comAplicativo);

  return (
    <Moldura titulo={`Pedido ${pedido.codigo}`} classe={estilos.pagina}>
      <section className={estilos.compraSecao}>
        <div className={landing.container}>
          {noCaminho && <Percurso atual={pendente ? 2 : 3} />}

          <div className={estilos.duasColunas}>
            <div className={conta.placa}>
              {situacao === "paid" && <Chegada />}
              {/* a chave troca o título junto com a situação e leva o foco
                  até ele de novo, para o leitor de tela anunciar a mudança */}
              <Titulo focar key={situacao}>
                {TITULO_DA_SITUACAO[situacao]}
              </Titulo>
              <p className={estilos.pedidoDados}>
                Pedido <strong>{pedido.codigo}</strong>, feito em{" "}
                {DATA.format(new Date(pedido.feitoEm))} por{" "}
                <strong>{pedido.comprador.nome}</strong>.
              </p>

              {pedido.deTeste && (
                <div className={`${estilos.exemplo} ${estilos.pedidoAviso}`}>
                  <p className={estilos.exemploTitulo}>
                    Este é um pedido de teste
                  </p>
                  <p>
                    Ele foi feito com a chave de teste da AbacatePay: nenhum
                    pagamento é de verdade, e nada vai ser produzido.
                  </p>
                </div>
              )}

              {noCaminho ? (
                <div className={estilos.pedidoBloco}>
                  <h2 className={conta.secaoTitulo}>O caminho do pedido</h2>
                  <ol className={`${home.etapasApp} ${conta.etapas}`}>
                    {ETAPAS_DO_PEDIDO.map((etapa, indice) => {
                      const atual = indice === pedido.etapa;
                      const classes = [home.etapaApp];

                      if (atual) {
                        classes.push(conta.etapaAtual);
                      } else if (indice > pedido.etapa) {
                        classes.push(estilos.aFazer);
                      }

                      return (
                        <li
                          className={classes.join(" ")}
                          key={etapa}
                          aria-current={atual ? "step" : undefined}
                        >
                          <span>
                            {etapa}
                            {atual && (
                              <span className={conta.etapaRotulo}>
                                {O_QUE_ACONTECE[indice]}
                              </span>
                            )}
                          </span>
                        </li>
                      );
                    })}
                  </ol>
                </div>
              ) : (
                <div className={estilos.pedidoBloco}>
                  <p>{PEDIDO_PARADO[situacao]}</p>
                </div>
              )}

              {temRastreio && (
                <div className={estilos.pedidoBloco}>
                  <h2 className={conta.secaoTitulo}>Rastreamento da entrega</h2>
                  {rastreio.transportadora && (
                    <p>
                      Transportadora: <strong>{rastreio.transportadora}</strong>
                    </p>
                  )}
                  {rastreio.codigo && (
                    <p>
                      Código de rastreamento:{" "}
                      <code className={conta.codigoTexto}>
                        {rastreio.codigo}
                      </code>
                    </p>
                  )}
                  {rastreio.url && (
                    <p>
                      <a
                        className={estilos.linkForte}
                        href={rastreio.url}
                        target="_blank"
                        rel="noopener noreferrer"
                      >
                        Acompanhar entrega
                      </a>
                    </p>
                  )}
                </div>
              )}

              {temCodigos && (
                <div className={estilos.pedidoBloco}>
                  <h2 className={conta.secaoTitulo}>Ativação do aplicativo</h2>
                  <AvisoDoApp variante="amarelo" />
                  <p>
                    {pedido.codigosAtivacao.length === 1
                      ? "Use o código abaixo no aplicativo Super Pista para liberar todos os tabuleiros comprados neste pedido."
                      : "Use os códigos abaixo no aplicativo Super Pista. Cada código libera os tabuleiros indicados ao lado dele."}{" "}
                    Cada código ativa o aplicativo em{" "}
                    <strong>até 2 aparelhos permanentes</strong>:
                  </p>
                  <ul>
                    {pedido.codigosAtivacao.map((item) => (
                      <li key={item.id || item.code}>
                        <strong>{item.code}</strong> ({tabuleirosDoCodigo(item)}
                        )
                      </li>
                    ))}
                  </ul>
                  <p className={conta.dica}>
                    <strong>Funciona sem internet:</strong> a conexão só é
                    necessária na primeira vez para ativar o código. Depois
                    disso, a Realidade Aumentada e a cidade 3D funcionam 100%
                    offline, em qualquer lugar.
                    <br />
                    <strong>Trocou de celular?</strong> Se você trocar de
                    aparelho e precisar liberar o acesso em um novo celular ou
                    tablet, envie um e-mail para{" "}
                    <a href="mailto:contato@superpista.com">
                      contato@superpista.com
                    </a>{" "}
                    com o número do seu pedido e nós transferimos o acesso para
                    o novo aparelho.
                    <br />
                    <strong>Manual do tabuleiro:</strong>{" "}
                    <Link href={LINK_MANUAL}>
                      leia as instruções completas de montagem, requisitos e uso
                      do aplicativo
                    </Link>
                    .
                  </p>
                </div>
              )}

              {!temCodigos && situacao === "paid" && temAplicativo && (
                <div className={estilos.pedidoBloco}>
                  <AvisoDoApp variante="amarelo" />
                </div>
              )}

              <div className={estilos.pedidoBloco}>
                <h2 className={conta.secaoTitulo}>Entrega</h2>
                <address className={estilos.endereco}>
                  {pedido.comprador.nome}
                  <br />
                  {entrega.rua}, {entrega.numero}
                  {entrega.complemento && `, ${entrega.complemento}`}
                  <br />
                  {entrega.bairro}, {entrega.cidade}/{entrega.estado}
                  <br />
                  CEP {entrega.cep}
                </address>
                <p className={conta.dica}>
                  <Link className={estilos.linkForte} href={LINK_ENTREGA}>
                    Consultar Política de Entrega e Prazo de Envio
                  </Link>
                </p>
              </div>

              <div className={conta.acoes}>
                <Link className={estilos.linkForte} href={LINK_LOJA}>
                  Voltar para a loja
                </Link>
              </div>
            </div>

            <Resumo titulo="O que você pediu" contas={pedido} comItens>
              {pendente && (
                <>
                  {vendasPausadas && (
                    <AvisoLojaPausada variante="claro" compacto />
                  )}
                  {temAplicativo && <AvisoDoApp compacto />}
                  {vendasPausadas ? (
                    <button className={landing.botao} type="button" disabled>
                      {ROTULO_VENDAS_PAUSADAS}
                    </button>
                  ) : (
                    <a className={landing.botao} href={pedido.linkDePagamento}>
                      Pagar agora
                    </a>
                  )}
                  <p className={`${estilos.resumoNota} ${landing.dado}`}>
                    Pix, boleto ou cartão, na página da AbacatePay. Já pagou? A
                    confirmação aparece aqui sozinha, em instantes.
                  </p>
                </>
              )}
            </Resumo>
          </div>
        </div>
      </section>
      <Faixa />
    </Moldura>
  );
}

export default Pedido;
