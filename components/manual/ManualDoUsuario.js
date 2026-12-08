import Link from "next/link";
import landing from "components/landing/landing.module.css";
import estilos from "components/manual/manual.module.css";
import AvisoDoApp from "components/loja/AvisoDoApp.js";
import {
  LINK_CONTA,
  LINK_CRIAR_CONTA,
  LINK_LOGIN,
  LINK_PRIVACIDADE,
} from "components/conta/links.js";
import {
  LINK_APLICATIVO,
  LINK_DUVIDAS,
  LINK_LOJA,
} from "components/loja/links.js";

// Índice oficial das 9 seções do manual do usuário (QR Code da sacola).
export const SECOES_DO_MANUAL = [
  { id: "informacoes", numero: "1", titulo: "Informações importantes" },
  { id: "idade", numero: "2", titulo: "Idade recomendada" },
  {
    id: "requisitos",
    numero: "3",
    titulo: "Requisitos mínimos para celular ou tablet",
  },
  { id: "montagem", numero: "4", titulo: "Montando o tabuleiro Super Pista" },
  {
    id: "como-ativar",
    numero: "5",
    titulo: "Como ativar imagens 3D na tela",
  },
  { id: "imagens-3d", numero: "6", titulo: "Ativando as imagens 3D na tela" },
  {
    id: "compartilhar",
    numero: "7",
    titulo: "Compartilhe as imagens 3D do tabuleiro",
  },
  { id: "conservacao", numero: "8", titulo: "Conservação do tabuleiro" },
  { id: "atendimento", numero: "9", titulo: "Atendimento ao cliente" },
];

function CabecalhoDaSecao({ numero, idTitulo, titulo }) {
  return (
    <div className={estilos.blocoCabecalho}>
      <span className={estilos.numero} aria-hidden="true">
        {numero}
      </span>
      <h2 id={idTitulo}>{titulo}</h2>
    </div>
  );
}

// Manual completo dos tabuleiros Super Pista, acessado pelo QR Code da sacola
// e pelos links de ajuda do site.
function ManualDoUsuario() {
  return (
    <>
      <section className={estilos.topo}>
        <div className={`${landing.container} ${estilos.topoConteudo}`}>
          <span className={estilos.etiqueta}>Manual do usuário</span>
          <h1 className={landing.h1}>Manual do Tabuleiro Super Pista</h1>
          <p className={estilos.topoSubtitulo}>
            Guia completo para montar o tabuleiro, conferir a compatibilidade do
            aparelho, ativar as imagens 3D no aplicativo, conservar as peças e
            falar com o nosso atendimento.
          </p>
        </div>
      </section>

      <section className={estilos.secao} aria-label="Conteúdo do manual">
        <div className={`${landing.container} ${estilos.grade}`}>
          <aside className={estilos.lateral}>
            <nav className={estilos.menuCard} aria-label="Menu do manual">
              <h2 className={estilos.menuTitulo}>Menu do manual</h2>
              <ol className={estilos.menuLista}>
                {SECOES_DO_MANUAL.map((secao) => (
                  <li key={secao.id}>
                    <a className={estilos.menuLink} href={`#${secao.id}`}>
                      <span className={estilos.menuNumero} aria-hidden="true">
                        {secao.numero}
                      </span>
                      <span>{secao.titulo}</span>
                    </a>
                  </li>
                ))}
              </ol>
            </nav>

            <div className={estilos.suporteCard}>
              <h2>Precisa de ajuda?</h2>
              <p>
                Dúvidas ou problemas com o produto? Escreva para a equipe do
                Super Pista (retorno em até 2 dias úteis).
              </p>
              <a
                className={estilos.suporteEmail}
                href="mailto:contato@superpista.com"
              >
                contato@superpista.com
              </a>
            </div>
          </aside>

          <div className={estilos.conteudo}>
            <section
              className={estilos.bloco}
              id="informacoes"
              aria-labelledby="titulo-informacoes"
            >
              <CabecalhoDaSecao
                numero="1"
                idTitulo="titulo-informacoes"
                titulo="Informações importantes"
              />
              <ul>
                <li>
                  O Tabuleiro físico + App SUPERPISTA não é um jogo; eles fazem
                  parte do mesmo produto.
                </li>
                <li>
                  O tabuleiro serve como base para as crianças brincarem sobre
                  ele, usando os brinquedos que já possuem.
                </li>
                <li>
                  SUPERPISTA não é vendido em lojas físicas — é um produto sob
                  encomenda.
                </li>
                <li>
                  O tabuleiro físico pode ser personalizado com o nome ou
                  apelido da criança; consulte as condições na{" "}
                  <Link href={LINK_LOJA}>loja do site</Link>.
                </li>
                <li>Não haverá custos extras para usar o aplicativo.</li>
                <li>
                  O aplicativo pode ser usado em até 2 celulares ou tablets
                  Android compatíveis (total de 2 dispositivos; versão para
                  Apple em breve).
                </li>
                <li>
                  Pode ser usado sem internet após o primeiro acesso e ativação.
                </li>
                <li>
                  O tabuleiro pode ser usado com ou sem o uso de celular ou
                  tablet.
                </li>
              </ul>
            </section>

            <section
              className={estilos.bloco}
              id="idade"
              aria-labelledby="titulo-idade"
            >
              <CabecalhoDaSecao
                numero="2"
                idTitulo="titulo-idade"
                titulo="Idade recomendada"
              />
              <ul>
                <li>
                  <strong>A partir de 4 anos:</strong> para brincar sem o uso de
                  dispositivos eletrônicos.
                </li>
                <li>
                  <strong>A partir de 6 anos:</strong> para brincar com o uso de
                  celulares ou tablets.
                </li>
              </ul>
              <div className={estilos.atencao} role="note">
                <p className={estilos.atencaoTitulo}>Atenção</p>
                <p>
                  As crianças devem estar sempre assistidas por um adulto
                  responsável quando usam dispositivos eletrônicos, por conter
                  elementos de Realidade Aumentada que surgem sobre as telas.
                </p>
              </div>
            </section>

            <section
              className={estilos.bloco}
              id="requisitos"
              aria-labelledby="titulo-requisitos"
            >
              <CabecalhoDaSecao
                numero="3"
                idTitulo="titulo-requisitos"
                titulo="Requisitos mínimos para celular ou tablet"
              />
              <AvisoDoApp variante="amarelo" />

              <div className={estilos.gradeRequisitos}>
                <div className={estilos.subbloco}>
                  <h3 className={estilos.subblocoTitulo}>
                    Android recomendado (disponível na Google Play Store)
                  </h3>
                  <ul>
                    <li>
                      Android 7.0 (Nougat) ou superior (alguns aparelhos podem
                      exigir versão mais recente segundo a certificação do
                      Google).
                    </li>
                    <li>
                      Dispositivo com suporte oficial ao ARCore (a própria
                      Google Play Store verifica a compatibilidade do aparelho
                      antes de instalar).
                    </li>
                    <li>
                      Google Play Services for AR (instalado automaticamente
                      pela Play Store nos aparelhos compatíveis).
                    </li>
                    <li>
                      Câmera, acelerômetro e giroscópio funcionando
                      corretamente.
                    </li>
                    <li>
                      Recomendado para bom desempenho: 4 GB de RAM e processador
                      Snapdragon 660/665 ou superior (ou equivalente).
                    </li>
                  </ul>
                  <p className={estilos.subblocoNota}>
                    Antes de comprar, pesquise por <strong>Super Pista</strong>{" "}
                    na Google Play Store para conferir se a instalação aparece
                    disponível no seu celular ou tablet, ou consulte a{" "}
                    <a
                      href="https://developers.google.com/ar/devices"
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      lista oficial de dispositivos compatíveis com ARCore
                    </a>{" "}
                    (página do Google, em inglês).
                  </p>
                </div>

                <div className={estilos.subbloco}>
                  <h3 className={estilos.subblocoTitulo}>
                    iPhone / iPad (previsão para a versão Apple — em breve)
                  </h3>
                  <p className={estilos.subblocoNota}>
                    A versão para Apple (iOS / App Store) ainda não está
                    disponível. Quando lançada, os requisitos base previstos do
                    ARKit são (podendo exigir versão mais recente do iOS na
                    publicação final):
                  </p>
                  <ul>
                    <li>
                      iOS 11 ou superior (compatível com ARKit; a versão mínima
                      exata será confirmada no lançamento).
                    </li>
                    <li>Processador Apple A9 ou superior.</li>
                    <li>
                      Exemplos de aparelhos com chip A9 ou superior: iPhone 6s e
                      6s Plus, iPhone SE (1ª geração), iPhone 7 e superiores, e
                      iPads compatíveis com ARKit.
                    </li>
                  </ul>
                </div>
              </div>
            </section>

            <section
              className={estilos.bloco}
              id="montagem"
              aria-labelledby="titulo-montagem"
            >
              <CabecalhoDaSecao
                numero="4"
                idTitulo="titulo-montagem"
                titulo="Montando o tabuleiro Super Pista"
              />
              <p>
                <strong>A montagem é muito simples:</strong>
              </p>
              <p>
                O tabuleiro contém 4 partes iguais e, em um dos cantos de cada
                parte, possui um número correspondente à posição de montagem:{" "}
                <strong>1, 2, 3 e 4</strong>. É só unir as partes seguindo esta
                sequência, de modo que os números se encontrem no centro do
                tabuleiro montado. Pronto, agora é só chamar as crianças para
                começar as brincadeiras!
              </p>
            </section>

            <section
              className={estilos.bloco}
              id="como-ativar"
              aria-labelledby="titulo-como-ativar"
            >
              <CabecalhoDaSecao
                numero="5"
                idTitulo="titulo-como-ativar"
                titulo="Como ativar imagens 3D na tela do celular ou tablet"
              />

              <div className={estilos.subbloco} id="tabuleiro-proprio">
                <h3 className={estilos.subblocoTitulo}>
                  5 A — Se o tabuleiro é seu, como usar o app
                </h3>
                <ol className={estilos.etapas}>
                  <li>
                    <span>
                      No site, após a confirmação do pagamento da compra, é
                      gerado um código de ativação único contendo números e
                      letras — enviado por e-mail e salvo também na página do
                      pedido e em <Link href={LINK_CONTA}>Minha conta</Link>.
                      Anote e guarde este código em um lugar seguro para
                      consultas futuras e não forneça estas informações para
                      ninguém.
                    </span>
                  </li>
                  <li>
                    <span>
                      No site, prossiga em{" "}
                      <Link href={LINK_CRIAR_CONTA}>criar uma conta</Link> com
                      login e senha para completar o acesso (ou entre em{" "}
                      <Link href={LINK_LOGIN}>Login</Link>, se já tiver
                      cadastro). Os seus dados são confidenciais e protegidos
                      pela Lei Geral de Proteção de Dados Pessoais (LGPD, Lei nº
                      13.709/2018) — confira em{" "}
                      <Link href={LINK_PRIVACIDADE}>
                        Termos de Uso e Privacidade
                      </Link>
                      .
                    </span>
                  </li>
                  <li>
                    <span>
                      No celular ou tablet Android compatível, baixe o app
                      SUPERPISTA na Google Play Store (versão para Apple em
                      breve).
                    </span>
                  </li>
                  <li>
                    <span>
                      Abra o app SUPERPISTA, faça login com a sua conta e insira
                      no campo indicado o código de ativação com números e
                      letras gerado na compra. Pronto, o app já está ativado.
                    </span>
                  </li>
                </ol>

                <div className={estilos.atencao} role="note">
                  <p className={estilos.atencaoTitulo}>
                    Atenção: limite de dispositivos
                  </p>
                  <p>
                    O app SUPERPISTA pode ser usado em até{" "}
                    <strong>2 dispositivos</strong> Android diferentes, sendo
                    que os 2 dispositivos poderão ser da mesma pessoa ou de 2
                    pessoas diferentes (de modo que cada uma das pessoas possa
                    ativar o app em somente 1 dispositivo por pessoa, dentro do
                    limite de 2 aparelhos por código). Em caso de perda ou troca
                    de aparelho, solicite um novo acesso pelo e-mail{" "}
                    <a href="mailto:contato@superpista.com">
                      contato@superpista.com
                    </a>{" "}
                    informando o número do pedido ou o código de ativação.
                  </p>
                  <p>
                    <strong>Importante:</strong> o app não funciona sem o
                    tabuleiro físico.
                  </p>
                </div>
              </div>

              <div className={estilos.subbloco} id="tabuleiro-de-amigo">
                <h3 className={estilos.subblocoTitulo}>
                  5 B — Se o tabuleiro é de um amigo, como usar o app
                </h3>
                <ol className={estilos.etapas}>
                  <li>
                    <span>
                      Baixe o app SUPERPISTA na Google Play Store em um aparelho
                      Android compatível (versão para Apple em breve).
                    </span>
                  </li>
                  <li>
                    <span>
                      <strong>Use como teste grátis:</strong> abra o app
                      SUPERPISTA e prossiga sem inserir o código de ativação. O
                      app vai funcionar por até <strong>3 dias corridos</strong>{" "}
                      e depois será bloqueado. Para desbloquear, é necessário
                      adquirir o produto na{" "}
                      <Link href={LINK_LOJA}>loja do site</Link>.
                    </span>
                  </li>
                </ol>

                <div className={estilos.atencao} role="note">
                  <p className={estilos.atencaoTitulo}>Atenção</p>
                  <p>O app não funciona sem o tabuleiro físico.</p>
                </div>
              </div>
            </section>

            <section
              className={estilos.bloco}
              id="imagens-3d"
              aria-labelledby="titulo-imagens-3d"
            >
              <CabecalhoDaSecao
                numero="6"
                idTitulo="titulo-imagens-3d"
                titulo="Ativando as imagens 3D na tela"
              />
              <p>
                Aponte a câmera do app SUPERPISTA sobre a figura indicada no
                tabuleiro (<strong>Parte 1</strong>), e todos os elementos 3D
                surgem na tela.
              </p>
              <div className={estilos.atencao} role="note">
                <p className={estilos.atencaoTitulo}>Atenção</p>
                <p>
                  A câmera original do celular não ativa os elementos 3D; é
                  necessário usar a câmera dentro do app SUPERPISTA.
                </p>
              </div>
            </section>

            <section
              className={estilos.bloco}
              id="compartilhar"
              aria-labelledby="titulo-compartilhar"
            >
              <CabecalhoDaSecao
                numero="7"
                idTitulo="titulo-compartilhar"
                titulo="Compartilhe as imagens 3D do tabuleiro"
              />
              <p>
                No app SUPERPISTA, ao clicar no botão da câmera é possível tirar
                uma foto e surgem opções de compartilhar a foto nas redes
                sociais. Faça uma pose legal, fotografe e envie para os amigos e
                familiares.
              </p>
            </section>

            <section
              className={estilos.bloco}
              id="conservacao"
              aria-labelledby="titulo-conservacao"
            >
              <CabecalhoDaSecao
                numero="8"
                idTitulo="titulo-conservacao"
                titulo="Conservação do tabuleiro"
              />
              <ul>
                <li>
                  Guarde ou armazene na posição deitada sobre uma base plana
                  para não empenar.
                </li>
                <li>Teme umidade: o local deve estar seco e sem umidade.</li>
              </ul>
            </section>

            <section
              className={estilos.bloco}
              id="atendimento"
              aria-labelledby="titulo-atendimento"
            >
              <CabecalhoDaSecao
                numero="9"
                idTitulo="titulo-atendimento"
                titulo="Atendimento ao cliente"
              />
              <p>
                Dúvidas ou problemas com o produto? Envie um e-mail para{" "}
                <a href="mailto:contato@superpista.com">
                  contato@superpista.com
                </a>{" "}
                descrevendo o ocorrido. Se desejar, encaminhe{" "}
                <strong>até 3 fotos nítidas</strong> (mín. 1280 × 720 px) ou{" "}
                <strong>1 vídeo de até 30 segundos</strong> em HD ou Full HD,
                demonstrando o problema. Nosso prazo de retorno é de{" "}
                <strong>até 2 dias úteis</strong>.
              </p>
              <p className={estilos.destaquePolitica}>
                Para sua segurança, todas as comunicações são mantidas em
                caráter privado e arquivadas. Solicitamos que o atendimento seja
                conduzido com respeito e cordialidade. Mensagens contendo
                ofensas, ameaças, difamação ou qualquer conteúdo inadequado
                poderão ser registradas e utilizadas para a adoção das medidas
                administrativas e legais cabíveis contra o responsável.
              </p>
              <p>
                Visite o nosso site e acompanhe as novidades e próximos
                lançamentos: <Link href="/">superpista.com</Link>.
              </p>
              <div className={estilos.rodapeManual}>
                <Link
                  className={`${landing.botao} ${landing.botaoCompacto}`}
                  href={LINK_APLICATIVO}
                >
                  Passo a passo do aplicativo
                </Link>
                <Link href={LINK_DUVIDAS}>Dúvidas frequentes</Link>
                <Link href={LINK_LOJA}>Ver tabuleiros na loja</Link>
              </div>
            </section>
          </div>
        </div>
      </section>
    </>
  );
}

export default ManualDoUsuario;
