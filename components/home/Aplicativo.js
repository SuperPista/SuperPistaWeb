import Link from "next/link";
import landing from "components/landing/landing.module.css";
import estilos from "components/home/home.module.css";
import VideoEmLoop from "components/midia/VideoEmLoop.js";
import { LINK_LOGIN, LINK_CRIAR_CONTA } from "components/conta/links.js";
import { LINK_MANUAL } from "components/loja/links.js";
import AvisoDoApp from "components/loja/AvisoDoApp.js";

// O caminho até a cidade aparecer na tela. É aqui que a conta do site entra:
// o aplicativo pede login para ativar o código que vem com o tabuleiro. As
// telas da conta mostram o mesmo caminho, com o passo em que a pessoa está.
export const ETAPAS = [
  "Baixe o app Super Pista na Google Play Store (disponível por enquanto apenas para Android; versão para Apple em breve). Teste grátis por 3 dias em aparelhos Android compatíveis.",
  "Crie sua conta aqui no site e confirme pelo link que chega no seu e-mail.",
  "No app, faça login e digite o código de ativação do seu pedido (disponível em Minha conta) para liberar até 2 aparelhos Android permanentes.",
  "Aponte a câmera para a imagem alvo da peça 1 e veja a cidade surgir em 3D, mesmo sem internet.",
];

// A seção aparece em /aplicativo e na página de cada tabuleiro. `legenda` é
// para as páginas em que o vídeo não mostra a cidade daquele produto.
function Aplicativo({ legenda }) {
  return (
    <section
      className={`${landing.secao} ${estilos.fundoVermelho}`}
      id="aplicativo"
    >
      <div className={`${landing.container} ${estilos.appGrade}`}>
        <figure className={estilos.appFigura}>
          <div className={estilos.appVideo}>
            <VideoEmLoop
              className={`${estilos.videoMidia} ${estilos.videoApp}`}
              src="/home/app-semaforo.mp4"
              poster="/home/app-semaforo-poster.webp"
              rotulo="A cidade em 3D sobre o tabuleiro, com o semáforo passando do vermelho para o verde ao lado de um radar."
            />
          </div>
          {legenda && (
            <figcaption className={`${estilos.appLegenda} ${landing.dado}`}>
              {legenda}
            </figcaption>
          )}
        </figure>

        <div className={estilos.appTexto}>
          <h2 className={landing.h2}>A cidade de pé na tela do celular</h2>
          <p className={`${landing.corpo} ${estilos.corpoClaro}`}>
            O aplicativo Super Pista usa Realidade Aumentada: a câmera do
            celular ou do tablet Android reconhece o tabuleiro e levanta a
            cidade em 3D em cima dele. No momento, o app está disponível apenas
            na Google Play Store (Android) — a versão para Apple (iOS) ainda não
            está disponível e chegará em breve. O código de ativação do pedido
            fica disponível na sua conta, libera até 2 dispositivos permanentes
            e, depois de ativado, a cidade funciona 100% offline, sem precisar
            de internet. Amigos e outros aparelhos Android também podem testar
            grátis por 3 dias.
          </p>

          <AvisoDoApp />

          <ol className={estilos.etapasApp}>
            {ETAPAS.map((etapa) => (
              <li className={estilos.etapaApp} key={etapa}>
                {etapa}
              </li>
            ))}
          </ol>

          <div className={estilos.appAcoes}>
            <Link className={landing.botao} href={LINK_CRIAR_CONTA}>
              Criar conta
            </Link>
            <Link
              className={`${landing.botao} ${estilos.botaoBranco}`}
              href={LINK_LOGIN}
            >
              Login
            </Link>
          </div>

          <p className={`${estilos.aviso} ${landing.dado}`}>
            Com celular ou tablet Android (Apple em breve), indicado a partir de
            6 anos e sempre com um adulto por perto.{" "}
            <Link className={estilos.linkClaro} href={LINK_MANUAL}>
              Leia o manual completo do tabuleiro
            </Link>
            .
          </p>
        </div>
      </div>
    </section>
  );
}

export default Aplicativo;
