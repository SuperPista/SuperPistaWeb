import Link from "next/link";
import landing from "components/landing/landing.module.css";
import estilos from "components/manual/manual.module.css";
import DocumentoEditorial, {
  CabecalhoDaSecao,
} from "components/manual/DocumentoEditorial.js";
import {
  LINK_DUVIDAS,
  LINK_ENTREGA,
  LINK_LOJA,
  LINK_MANUAL,
} from "components/loja/links.js";

// Índice oficial das 11 seções da Política de Trocas, Devoluções e Reembolsos.
export const SECOES_DA_DEVOLUCAO = [
  { id: "arrependimento", numero: "1", titulo: "Direito de arrependimento" },
  { id: "garantia-legal", numero: "2", titulo: "Garantia legal" },
  {
    id: "como-solicitar",
    numero: "3",
    titulo: "Como solicitar troca ou devolução",
  },
  { id: "custos-frete", numero: "4", titulo: "Custos de frete" },
  { id: "prazos-reembolso", numero: "5", titulo: "Prazos para reembolso" },
  {
    id: "como-funciona-reembolso",
    numero: "6",
    titulo: "Como funciona o reembolso",
  },
  {
    id: "troca",
    numero: "7",
    titulo: "Troca por outros produtos e frete",
  },
  { id: "reenvio", numero: "8", titulo: "Reenvio do produto" },
  {
    id: "personalizados",
    numero: "9",
    titulo: "Informações importantes sobre produtos personalizados",
  },
  {
    id: "trocas-devolucoes",
    numero: "10",
    titulo: "Informações importantes sobre trocas e devoluções",
  },
  { id: "atendimento", numero: "11", titulo: "Atendimento ao cliente" },
];

// Política oficial de trocas, devoluções e reembolsos da Super Pista,
// mantendo o texto oficial e o e-mail único de atendimento da loja.
function PoliticaDeDevolucao() {
  return (
    <DocumentoEditorial
      etiqueta="Política de trocas e devoluções"
      titulo="Política de Trocas, Devoluções e Reembolsos"
      subtitulo="Leia todas as informações para produtos de pronta entrega ou personalizados confeccionados sob encomenda, incluindo tabuleiros, brinquedos e demais itens produzidos com nome, texto, imagem ou qualquer informação fornecida pelo cliente."
      ariaConteudo="Conteúdo da política de trocas, devoluções e reembolsos"
      ariaMenu="Menu da política de trocas e devoluções"
      tituloMenu="Menu"
      secoes={SECOES_DA_DEVOLUCAO}
      tituloSuporte="Atendimento ao cliente"
      textoSuporte="Atendimento por e-mail de segunda a sexta-feira, das 9h às 16h (dias úteis), com prazo de resposta de até 5 dias úteis."
    >
      <section
        className={estilos.bloco}
        id="arrependimento"
        aria-labelledby="titulo-arrependimento"
      >
        <CabecalhoDaSecao
          numero="1"
          idTitulo="titulo-arrependimento"
          titulo="Direito de arrependimento"
        />
        <p>
          As compras realizadas através do site caracterizam contratação fora do
          estabelecimento comercial e estão sujeitas ao disposto no artigo 49 da
          Lei nº 8.078/1990 (Código de Defesa do Consumidor).
        </p>
        <p>
          <strong>Quando o produto tem pronta entrega:</strong> a Lei assegura
          ao consumidor o direito de desistir da compra no prazo de até{" "}
          <strong>7 (sete) dias corridos</strong> contados da data do
          recebimento do produto.
        </p>
        <p>
          <strong>Quando o produto é personalizado:</strong> por se tratar de
          produto personalizado e confeccionado exclusivamente para o cliente,
          cada solicitação de cancelamento será analisada individualmente,
          observando a legislação vigente, as características da personalização
          e os direitos do consumidor. O cancelamento poderá ser solicitado
          antes do início da produção sem qualquer custo ao comprador.
        </p>
      </section>

      <section
        className={estilos.bloco}
        id="garantia-legal"
        aria-labelledby="titulo-garantia-legal"
      >
        <CabecalhoDaSecao
          numero="2"
          idTitulo="titulo-garantia-legal"
          titulo="Garantia legal"
        />
        <p>
          Nos termos do artigo 26 do Código de Defesa do Consumidor, os produtos
          duráveis possuem garantia legal de <strong>90 (noventa) dias</strong>{" "}
          para reclamação de defeitos de fabricação, contados da data do
          recebimento do produto.
        </p>
        <div className={estilos.subbloco}>
          <h3 className={estilos.subblocoTitulo}>A garantia cobre</h3>
          <ul>
            <li>Defeitos de fabricação;</li>
            <li>Erros de personalização realizados pela empresa;</li>
            <li>
              Divergência entre o produto recebido e os dados efetivamente
              aprovados pelo cliente.
            </li>
          </ul>
        </div>
        <div className={estilos.subbloco}>
          <h3 className={estilos.subblocoTitulo}>A garantia não cobre</h3>
          <ul>
            <li>Desgaste natural decorrente do uso;</li>
            <li>
              Danos causados por quedas, impactos ou armazenamento inadequado ou
              com umidade;
            </li>
            <li>Uso inadequado do produto;</li>
            <li>
              Erros de grafia, nomes, datas ou demais informações fornecidas
              incorretamente pelo comprador durante a realização do pedido.
            </li>
          </ul>
        </div>
      </section>

      <section
        className={estilos.bloco}
        id="como-solicitar"
        aria-labelledby="titulo-como-solicitar"
      >
        <CabecalhoDaSecao
          numero="3"
          idTitulo="titulo-como-solicitar"
          titulo="Como solicitar troca ou devolução"
        />
        <p>
          O cliente deverá entrar em contato através do e-mail{" "}
          <a href="mailto:contato@superpista.com">contato@superpista.com</a>.
        </p>
        <div className={estilos.subbloco}>
          <h3 className={estilos.subblocoTitulo}>
            A solicitação deverá conter
          </h3>
          <ul>
            <li>Nome completo;</li>
            <li>Número do pedido;</li>
            <li>Descrição detalhada da solicitação;</li>
            <li>
              Se desejar, envie até 3 (três) fotos ou 1 (um) vídeo de até 30
              segundos demonstrando o problema.
            </li>
          </ul>
        </div>
        <div className={estilos.subbloco}>
          <h3 className={estilos.subblocoTitulo}>
            Recomendações para fotos e vídeos
          </h3>
          <ul>
            <li>Imagens nítidas e bem iluminadas;</li>
            <li>Fotos sem edição ou filtros;</li>
            <li>Registro do produto completo e do detalhe do problema;</li>
            <li>Vídeos com resolução mínima recomendada de 720p;</li>
            <li>
              Fotos com resolução mínima recomendada de 1280 × 720 pixels.
            </li>
          </ul>
        </div>
      </section>

      <section
        className={estilos.bloco}
        id="custos-frete"
        aria-labelledby="titulo-custos-frete"
      >
        <CabecalhoDaSecao
          numero="4"
          idTitulo="titulo-custos-frete"
          titulo="Custos de frete"
        />
        <p>
          <strong>Produto já enviado:</strong> se o produto já tiver sido
          enviado ao cliente, os custos de devolução para nossa empresa serão de
          responsabilidade do comprador, exceto quando a devolução decorrer de
          defeito de fabricação, erro de personalização realizado pela empresa
          ou hipótese legal que determine responsabilidade do fornecedor.
        </p>
        <p>
          <strong>Produto não enviado:</strong> caso o pedido ainda não tenha
          sido enviado, não haverá cobrança de frete para cancelamento da
          compra.
        </p>
      </section>

      <section
        className={estilos.bloco}
        id="prazos-reembolso"
        aria-labelledby="titulo-prazos-reembolso"
      >
        <CabecalhoDaSecao
          numero="5"
          idTitulo="titulo-prazos-reembolso"
          titulo="Prazos para reembolso"
        />
        <p>
          <strong>Pedido ainda não enviado:</strong> o reembolso será realizado
          em até <strong>5 (cinco) dias úteis</strong> após a confirmação do
          cancelamento.
        </p>
        <p>
          <strong>Pedido já enviado:</strong> o reembolso será realizado em até{" "}
          <strong>10 (dez) dias úteis</strong> após o recebimento e aprovação da
          análise do produto devolvido.
        </p>
      </section>

      <section
        className={estilos.bloco}
        id="como-funciona-reembolso"
        aria-labelledby="titulo-como-funciona-reembolso"
      >
        <CabecalhoDaSecao
          numero="6"
          idTitulo="titulo-como-funciona-reembolso"
          titulo="Como funciona o reembolso"
        />
        <p>
          <strong>Compras no Cartão de Crédito:</strong> após a aprovação da
          devolução, será solicitado o estorno junto à administradora do cartão
          de crédito. O prazo para visualização do crédito dependerá da
          operadora do cartão e do fechamento da fatura.
        </p>
        <p>
          <strong>Compras por PIX:</strong> o reembolso será realizado através
          de transferência PIX para conta ou chave PIX de titularidade do
          comprador.
        </p>
        <p>
          <strong>Compras por Boleto Bancário:</strong> o reembolso será
          efetuado por transferência bancária para conta de titularidade do
          comprador.
        </p>
        <p>
          <strong>Compras por Depósito Bancário:</strong> o valor será devolvido
          por transferência bancária para conta de titularidade do comprador.
        </p>
      </section>

      <section
        className={estilos.bloco}
        id="troca"
        aria-labelledby="titulo-troca"
      >
        <CabecalhoDaSecao
          numero="7"
          idTitulo="titulo-troca"
          titulo="Troca por outros produtos e frete"
        />
        <p>
          O cliente poderá solicitar a troca do produto por outro item
          disponível para venda.
        </p>
        <ul>
          <li>
            <strong>Produto com valor igual:</strong> a troca será realizada sem
            cobrança de diferença de valor.
          </li>
          <li>
            <strong>Produto com valor maior:</strong> o cliente deverá efetuar o
            pagamento da diferença antes do envio do novo produto.
          </li>
          <li>
            <strong>Produto com valor menor:</strong> a diferença será
            restituída ao comprador através de crédito, PIX ou outro meio
            acordado entre as partes.
          </li>
        </ul>
        <p>
          <strong>Frete na troca:</strong> o custo do frete para envio do novo
          produto será de responsabilidade do comprador.
        </p>
      </section>

      <section
        className={estilos.bloco}
        id="reenvio"
        aria-labelledby="titulo-reenvio"
      >
        <CabecalhoDaSecao
          numero="8"
          idTitulo="titulo-reenvio"
          titulo="Reenvio do produto"
        />
        <p>
          Após o recebimento do produto devolvido e aprovação da análise
          técnica, o novo prazo de entrega será o mesmo informado no pedido
          original, contado a partir da data de recebimento da devolução em
          nossa empresa.
        </p>
      </section>

      <section
        className={estilos.bloco}
        id="personalizados"
        aria-labelledby="titulo-personalizados"
      >
        <CabecalhoDaSecao
          numero="9"
          idTitulo="titulo-personalizados"
          titulo="Informações importantes sobre produtos personalizados"
        />
        <p>
          Para garantir uma análise rápida e uma eventual troca ou devolução sem
          complicações:
        </p>
        <ul>
          <li>
            Verifique atentamente a grafia do nome e demais informações de
            personalização antes de finalizar a compra;
          </li>
          <li>
            Os produtos personalizados são confeccionados de acordo com as
            informações fornecidas pelo cliente;
          </li>
          <li>
            É responsabilidade do comprador conferir cuidadosamente os dados
            informados no momento da compra;
          </li>
          <li>
            Não serão aceitas reclamações por erros de personalização
            decorrentes de informações incorretas fornecidas pelo próprio
            cliente;
          </li>
          <li>
            Confira todas as informações do pedido antes da aprovação da
            produção.
          </li>
        </ul>
      </section>

      <section
        className={estilos.bloco}
        id="trocas-devolucoes"
        aria-labelledby="titulo-trocas-devolucoes"
      >
        <CabecalhoDaSecao
          numero="10"
          idTitulo="titulo-trocas-devolucoes"
          titulo="Informações importantes sobre trocas e devoluções"
        />
        <p>
          Para a segurança do comprador, fazemos registros de imagens de todos
          os produtos e pedidos antes de serem despachados. Após o recebimento
          do produto devolvido, nossa equipe realizará uma análise técnica para
          verificar suas reais condições:
        </p>
        <ul>
          <li>
            A responsabilidade do produto chegar íntegro em nosso
            estabelecimento é de quem está enviando;
          </li>
          <li>
            Envie o produto acompanhado da nota fiscal ou comprovante de compra;
          </li>
          <li>
            Para aprovação do reembolso, o produto deverá estar em condições
            compatíveis com a finalidade da solicitação apresentada;
          </li>
          <li>
            Preserve a embalagem original sempre que possível, não use fitas
            colantes diretamente sobre o produto, proteja o item com papelão ou
            plástico bolha ou saco plástico;
          </li>
          <li>Não envie produtos com componentes faltantes;</li>
          <li>
            Caso seja constatado que o produto sofreu danos causados pelo
            comprador, uso inadequado, modificações, avarias por transporte não
            relacionadas à empresa ou qualquer condição que descaracterize o
            motivo informado para devolução, o reembolso poderá ser recusado;
          </li>
          <li>
            Nessa hipótese, o produto permanecerá à disposição do comprador para
            retirada via agendamento antecipado de pelo menos 3 dias úteis (a
            contratação de empresas de transporte ou aplicativo para a retirada
            do item é por conta do cliente);
          </li>
          <li>
            O prazo máximo para retirada será de 90 (noventa) dias corridos após
            a comunicação ao cliente; após esse prazo, caso não haja
            manifestação, é considerado abandono de mercadoria e o produto
            poderá ser descartado, reciclado ou doado para instituição
            educacional, beneficente ou de assistência social e nos desobriga a
            devolver o valor da compra;
          </li>
          <li>
            O cliente será comunicado por e-mail em até 5 (cinco) dias úteis
            após o recebimento do produto.
          </li>
        </ul>
      </section>

      <section
        className={estilos.bloco}
        id="atendimento"
        aria-labelledby="titulo-atendimento"
      >
        <CabecalhoDaSecao
          numero="11"
          idTitulo="titulo-atendimento"
          titulo="Atendimento ao cliente"
        />
        <p>
          <strong>E-mail:</strong>{" "}
          <a href="mailto:contato@superpista.com">contato@superpista.com</a>
        </p>
        <p>
          <strong>Horário de atendimento:</strong> de segunda a sexta-feira, das
          9h às 16h (dias úteis).
        </p>
        <p>
          <strong>Prazo para resposta:</strong> até 5 (cinco) dias úteis após o
          recebimento da solicitação.
        </p>
        <p>
          Nosso objetivo é garantir um atendimento transparente, rápido e
          eficiente para todos os clientes.
        </p>
        <p className={estilos.destaquePolitica}>
          Base legal: Código de Defesa do Consumidor (Lei nº 8.078/1990),
          especialmente artigos 18, 26, 35, 49 e demais disposições aplicáveis
          às relações de consumo.
        </p>
        <div className={estilos.rodapeManual}>
          <Link
            className={`${landing.botao} ${landing.botaoCompacto}`}
            href={LINK_LOJA}
          >
            Ver tabuleiros na loja
          </Link>
          <Link href={LINK_ENTREGA}>Política de entrega e envio</Link>
          <Link href={LINK_DUVIDAS}>Dúvidas frequentes</Link>
          <Link href={LINK_MANUAL}>Manual do tabuleiro</Link>
        </div>
      </section>
    </DocumentoEditorial>
  );
}

export default PoliticaDeDevolucao;
