import landing from "components/landing/landing.module.css";
import home from "components/home/home.module.css";
import estilos from "components/conta/conta.module.css";

const ETAPAS_DA_CONTA = [
  "Baixe o app Super Pista na Google Play Store (versão para Apple em breve).",
  "Crie sua conta aqui no site (somente para quem adquiriu o produto) e confirme pelo link que chega no seu e-mail.",
  "No app, faça login e digite o código de ativação do seu pedido (disponível em Minha conta) para liberar até 2 aparelhos Android permanentes.",
  "Aponte a câmera para a imagem alvo da peça 1 e veja a cidade surgir em 3D, mesmo sem internet.",
];

const PASSOS_AMIGO = [
  "1º Baixe o app na loja de aplicativos;",
  "2º Abra o app SUPERPISTA;",
  "3º Clique no botão INICIAR / TESTE e use por até 3 dias grátis.",
];

// Coluna ao lado dos formulários da conta: orientações claras de que a conta
// é exclusiva para quem adquiriu o tabuleiro, diferenciando quem já comprou
// de quem vai apenas testar o aplicativo no tabuleiro de um amigo.
function CaminhoDoApp({ etapaAtual, rotulo = "Você está aqui." }) {
  return (
    <aside className={estilos.lado} aria-labelledby="caminho-do-app">
      <div className={estilos.avisoConta} role="note">
        <p className={estilos.avisoContaTitulo}>ATENÇÃO:</p>
        <p>
          Aplicativo disponível apenas para Android, em breve para Apple (iOS).
          Saiba mais na descrição do produto ou na página Aplicativo.
        </p>
      </div>

      <h2 className={landing.h2} id="caminho-do-app">
        Se o tabuleiro é seu:
      </h2>
      <p className={`${estilos.ladoTexto} ${home.corpoClaro}`}>
        Crie sua conta <strong>somente se você adquiriu o produto</strong>. Siga
        o passo a passo abaixo para criar login e senha (é com eles que você
        entra no aplicativo SUPERPISTA e usa o código de ativação do seu
        pedido):
      </p>

      <ol className={`${home.etapasApp} ${estilos.etapas}`}>
        {ETAPAS_DA_CONTA.map((etapa, indice) => {
          const atual = indice + 1 === etapaAtual;

          return (
            <li
              className={
                atual ? `${home.etapaApp} ${estilos.etapaAtual}` : home.etapaApp
              }
              key={etapa}
              aria-current={atual ? "step" : undefined}
            >
              <span>
                {etapa}
                {atual && <span className={estilos.etapaRotulo}>{rotulo}</span>}
              </span>
            </li>
          );
        })}
      </ol>

      <div className={estilos.blocoAmigo}>
        <h3 className={estilos.blocoAmigoTitulo}>
          Se o tabuleiro é de um amigo:
        </h3>
        <p className={estilos.blocoAmigoTexto}>
          E você quer testar o produto,{" "}
          <strong>então não crie esta conta</strong>:
        </p>
        <ul className={estilos.blocoAmigoLista}>
          {PASSOS_AMIGO.map((passo) => (
            <li key={passo}>{passo}</li>
          ))}
        </ul>
      </div>

      <p className={estilos.avisoSemTabuleiro}>
        Atenção: o App não funciona sem o tabuleiro SUPERPISTA.
      </p>
    </aside>
  );
}

export default CaminhoDoApp;
