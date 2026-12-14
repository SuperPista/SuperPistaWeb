import { useEffect, useId, useState } from "react";
import Link from "next/link";
import estilos from "components/landing/landing.module.css";
import Descer from "components/landing/Descer.js";
import AvisoDoApp from "components/loja/AvisoDoApp.js";
import {
  DESCRICOES_POR_PRODUTO,
  Ilustracao,
  condicoesDoNome,
} from "components/loja/DescricaoCompleta.js";
import { SLUG_DO_TABULEIRO } from "components/loja/catalogo.js";
import { LINK_ENTREGA, LINK_MANUAL } from "components/loja/links.js";

// Monta as 7 abas recolhidas com especificações, condições do nome, entrega,
// devolução e manual do tabuleiro. Reaproveitável por futuras landing pages
// passando outro slug do catálogo ou lista própria de abas.
export function abasDoTabuleiro(slug = SLUG_DO_TABULEIRO) {
  const detalhes =
    DESCRICOES_POR_PRODUTO[slug] ?? DESCRICOES_POR_PRODUTO[SLUG_DO_TABULEIRO];

  return [
    {
      id: "montagem-medidas",
      titulo: "Montagem e medidas",
      conteudo: (
        <>
          <p>
            <strong>Como montar:</strong> junte as 4 partes iguais seguindo a
            numeração indicada em um dos cantos de cada peça (
            <strong>1, 2, 3 e 4</strong>) até os números se encontrarem no
            centro do tabuleiro.
          </p>
          <ul>
            <li>
              <strong>Medidas:</strong> cada peça mede{" "}
              <strong>38 × 38 cm</strong>; o tabuleiro montado mede{" "}
              <strong>76 × 76 cm</strong>. O nome da criança fica na parte 4.
            </li>
            <li>
              <strong>Material e acabamento:</strong> MDF de reflorestamento 3
              mm com tinta PVA atóxica e camada protetora (a tinta não solta).
            </li>
            <li>
              <strong>Conservação:</strong> guarde na posição deitada sobre base
              plana para não empenar, em local seco e sem umidade.
            </li>
            <li>
              <strong>Idade recomendada:</strong> a partir de{" "}
              <strong>4 anos</strong> sem dispositivos eletrônicos e a partir de{" "}
              <strong>6 anos</strong> com celular ou tablet, sempre com um
              adulto responsável por perto.
            </li>
          </ul>
        </>
      ),
    },
    {
      id: "nome-da-crianca",
      titulo: "Nome da criança",
      conteudo: (
        <>
          <ul>
            {condicoesDoNome.map((condicao) => (
              <li key={condicao}>{condicao}</li>
            ))}
          </ul>
          {detalhes.ilustracoes?.nomes && (
            <Ilustracao
              {...detalhes.ilustracoes.nomes}
              className={estilos.detalheExemplo}
              tamanhos="(min-width: 900px) 480px, 92vw"
            />
          )}
        </>
      ),
    },
    {
      id: "cidade-do-tema",
      titulo: detalhes.cidade,
      conteudo: (
        <>
          <p>
            Conheça as artes impressas e os elementos em 3D do{" "}
            <strong>{detalhes.tema.nome}</strong>:
          </p>
          <ul>
            {detalhes.tema.itens.map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>
        </>
      ),
    },
    {
      id: "aplicativo-3d",
      titulo: "Aplicativo 3D",
      conteudo: (
        <>
          <AvisoDoApp variante="amarelo" />
          <p>
            O tabuleiro físico e o app SUPERPISTA fazem parte do mesmo produto
            (sem custos extras para usar o aplicativo) e a brincadeira também
            funciona sem celular ou tablet.
          </p>
          <ul>
            <li>
              <strong>Android recomendado (Google Play Store):</strong> Android
              7.0 (Nougat) ou superior, suporte oficial ao ARCore (validado pela
              própria Play Store), Google Play Services for AR, câmera,
              acelerômetro e giroscópio (recomendado 4 GB de RAM e Snapdragon
              660/665 ou equivalente).
            </li>
            <li>
              <strong>iPhone / iPad (em breve):</strong> previsão base do ARKit
              para iOS 11 ou superior e chip A9+, sujeita à publicação final.
            </li>
            <li>
              <strong>Se o tabuleiro é seu:</strong> após a compra, crie sua
              conta no site, baixe o app na Play Store, faça login e digite o
              código de ativação do pedido para liberar até{" "}
              <strong>2 aparelhos Android permanentes</strong> (depois funciona
              100% offline).
            </li>
            <li>
              <strong>Se o tabuleiro é de um amigo:</strong> não é preciso criar
              conta — basta clicar em INICIAR / TESTE no app para usar grátis
              por até <strong>3 dias corridos</strong>.
            </li>
            <li>
              <strong>Como ativar as imagens 3D:</strong> aponte a câmera dentro
              do app SUPERPISTA para a figura alvo da <strong>Parte 1</strong>.
            </li>
          </ul>
        </>
      ),
    },
    {
      id: "devolucao",
      titulo: "Devolução",
      conteudo: (
        <>
          <p>
            Você tem até <strong>7 dias corridos</strong>, contados a partir do
            dia em que recebeu o produto, para devolver e receber o reembolso
            integral do valor pago, inclusive o frete.
          </p>
          <p>
            Dúvidas ou problemas com o produto? Escreva para{" "}
            <a href="mailto:contato@superpista.com">contato@superpista.com</a>{" "}
            descrevendo o ocorrido (se desejar, encaminhe até 3 fotos nítidas
            mín. 1280 × 720 px ou 1 vídeo de até 30 segundos em HD ou Full HD).
            Nosso prazo de retorno é de <strong>até 2 dias úteis</strong>.
          </p>
          <p>
            Consulte prazos de preparação, retorno de encomenda e atendimento na{" "}
            <Link href={LINK_ENTREGA} target="_blank" rel="noopener noreferrer">
              Política de Entrega e Prazo de Envio completa
            </Link>
            .
          </p>
        </>
      ),
    },
    {
      id: "entrega",
      titulo: "Entrega",
      conteudo: (
        <>
          <p>
            Os pedidos concluídos até as 12 horas do dia útil são contados como
            marco inicial para despacho para os próximos 2 dias úteis (nossos
            despachos saem de São Paulo - SP; considere o fuso horário de
            Brasília e feriados locais).
          </p>
          <ul>
            <li>
              <strong>Pagamentos e preparação:</strong> após confirmação do
              pagamento (PIX tem confirmação mais rápida; boleto ou depósito
              bancário dependem da compensação), pedidos personalizados e de
              pronta entrega têm prazo de até <strong>2 dias úteis</strong> para
              produção, separação, conferência e despacho.
            </li>
            <li>
              <strong>Prazo de transporte:</strong> o prazo dos Correios ou da
              transportadora passa a contar após o despacho e soma-se ao prazo
              interno de preparação.
            </li>
            <li>
              <strong>Rastreamento e reenvio:</strong> após o envio, o código de
              rastreamento chega por e-mail ou WhatsApp (quando informado). Use
              pontos de referência no endereço; em caso de retorno por endereço
              incorreto, destinatário ausente ou não retirada nos Correios, um
              novo frete é cobrado para reenvio.
            </li>
          </ul>
          <p>
            <Link href={LINK_ENTREGA} target="_blank" rel="noopener noreferrer">
              Abrir Política de Entrega e Prazo de Envio completa
            </Link>
          </p>
        </>
      ),
    },
    {
      id: "manual-completo",
      titulo: "Manual completo",
      conteudo: (
        <>
          <p>
            O manual oficial acompanha o QR Code na sacola do produto e reúne as
            9 etapas completas de uso:
          </p>
          <ul>
            <li>
              <strong>1 a 4:</strong> informações importantes do produto, idade
              recomendada, requisitos mínimos do aparelho e montagem das 4
              partes (1, 2, 3 e 4).
            </li>
            <li>
              <strong>5 a 7:</strong> ativação do app em até 2 dispositivos do
              comprador ou teste de 3 dias em aparelho de amigo, leitura da
              Parte 1 pela câmera do app e compartilhamento das fotos 3D.
            </li>
            <li>
              <strong>8 e 9:</strong> conservação deitada em local seco e
              atendimento em{" "}
              <a href="mailto:contato@superpista.com">contato@superpista.com</a>{" "}
              (retorno em até 2 dias úteis).
            </li>
          </ul>
          <p>
            <Link href={LINK_MANUAL} target="_blank" rel="noopener noreferrer">
              Abrir Manual completo do tabuleiro
            </Link>
          </p>
        </>
      ),
    },
  ];
}

// Seção de especificações recolhidas por padrão (somente os títulos aparecem),
// pensada para dar todas as respostas técnicas na landing sem alongar a tela.
function DetalhesRetrateis({
  titulo = "Todos os detalhes do produto",
  subtitulo = "Clique em qualquer aba para abrir as especificações, regras do nome, entrega, devolução e manual.",
  abas = abasDoTabuleiro(),
  abaSolicitada = null,
}) {
  const prefixo = useId();
  const [abertas, setAbertas] = useState(() =>
    abaSolicitada?.id ? [abaSolicitada.id] : [],
  );
  const [ultimoPedido, setUltimoPedido] = useState(abaSolicitada);

  if (abaSolicitada !== ultimoPedido) {
    setUltimoPedido(abaSolicitada);
    if (abaSolicitada?.id && !abertas.includes(abaSolicitada.id)) {
      setAbertas((atuais) => [...atuais, abaSolicitada.id]);
    }
  }

  useEffect(() => {
    function abrirPeloHash() {
      const hash = window.location.hash.replace(/^#aba-/, "");
      if (!hash) return;
      if (abas.some((aba) => aba.id === hash)) {
        setAbertas((atuais) =>
          atuais.includes(hash) ? atuais : [...atuais, hash],
        );
      }
    }

    const quadro = window.requestAnimationFrame(abrirPeloHash);
    window.addEventListener("hashchange", abrirPeloHash);
    return () => {
      window.cancelAnimationFrame(quadro);
      window.removeEventListener("hashchange", abrirPeloHash);
    };
  }, [abas]);

  function alternar(id) {
    setAbertas((atuais) =>
      atuais.includes(id)
        ? atuais.filter((atual) => atual !== id)
        : [...atuais, id],
    );
  }

  return (
    <section className={estilos.secao} id="detalhes-produto">
      <div className={estilos.container}>
        <div className={estilos.detalhesCabeca}>
          <h2 className={estilos.h2}>{titulo}</h2>
          <p className={estilos.corpo}>{subtitulo}</p>
        </div>

        <div className={estilos.perguntas}>
          {abas.map((aba) => {
            const aberta = abertas.includes(aba.id);
            const idConteudo = `${prefixo}-${aba.id}`;

            return (
              <div
                className={
                  aberta
                    ? `${estilos.pergunta} ${estilos.aberta}`
                    : estilos.pergunta
                }
                id={`aba-${aba.id}`}
                key={aba.id}
              >
                <h3 className={estilos.perguntaTitulo}>
                  <button
                    className={estilos.perguntaBotao}
                    type="button"
                    aria-expanded={aberta}
                    aria-controls={idConteudo}
                    onClick={() => alternar(aba.id)}
                  >
                    {aba.titulo}
                    <span className={estilos.marcador} aria-hidden="true" />
                  </button>
                </h3>

                <div className={estilos.respostaCaixa} id={idConteudo}>
                  <div className={estilos.respostaInterna}>
                    <div className={estilos.detalheCorpo}>{aba.conteudo}</div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      <Descer destino="#perguntas" rotulo="as perguntas" direita />
    </section>
  );
}

export default DetalhesRetrateis;
