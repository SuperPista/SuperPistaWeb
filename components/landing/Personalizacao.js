import estilos from "components/landing/landing.module.css";
import Descer from "components/landing/Descer.js";
import BotaoComprar from "components/landing/BotaoComprar.js";
import { FaixaDosNomes } from "components/loja/Compra.js";
import { SLUG_DO_TABULEIRO, produtoPorSlug } from "components/loja/catalogo.js";
import useNomeDaCrianca from "components/nome/useNomeDaCrianca.js";
import VideoEmLoop from "components/midia/VideoEmLoop.js";

const CRIANCAS = [
  {
    src: "/home/nome-sandrinho.mp4",
    poster: "/home/nome-sandrinho-poster.webp",
    rotulo: "Menino mostrando a peça do tabuleiro que tem o nome Sandrinho.",
  },
  {
    src: "/landing/nome-celinha.mp4",
    poster: "/landing/nome-celinha-poster.webp",
    rotulo: "Menina sorrindo com a peça do tabuleiro que tem o nome Celinha.",
  },
  {
    src: "/home/nome-rafinha.mp4",
    poster: "/home/nome-rafinha-poster.webp",
    rotulo: "Dois meninos mostrando a peça do tabuleiro com o nome Rafinha.",
  },
];

// O botão usa o nome que acabou de ser escrito: é a cidade que a pessoa está
// imaginando. Só o visual: nada é enviado ainda.
function Personalizacao({
  destinoCondicoes = "#aba-nome-da-crianca",
  aoAbrirCondicoes = null,
}) {
  const tabuleiro = produtoPorSlug(SLUG_DO_TABULEIRO);
  const { nome } = useNomeDaCrianca();
  const nomeEscrito =
    nome && nome[0].toUpperCase() + nome.slice(1).toLowerCase();

  return (
    <FaixaDosNomes
      produto={tabuleiro}
      id="nome"
      classeSecao={`${estilos.secao} ${estilos.escuro}`}
      titulo="Uma cidade inteira com o nome do seu filho"
      texto="Criança quase não tem nada que seja só dela. Essa cidade é: o nome ou apelido vai impresso no círculo amarelo de uma das peças, sem custo a mais. É opcional. Escreva abaixo e imagine a cara dela quando encontrar."
      nota={null}
      destinoCondicoes={destinoCondicoes}
      aoAbrirCondicoes={aoAbrirCondicoes}
      acaoRodape={
        <BotaoComprar className={estilos.botaoGrande}>
          {nomeEscrito
            ? `Quero o nome ${nomeEscrito} na cidade`
            : "Quero esse nome na cidade"}
        </BotaoComprar>
      }
      depoisContainer={
        <Descer destino="#presente" rotulo="o presente que vira lembrança" />
      }
    >
      <ul className={estilos.criancas}>
        {CRIANCAS.map((crianca) => (
          <li
            className={`${estilos.caixaMidia} ${estilos.crianca}`}
            key={crianca.src}
          >
            <VideoEmLoop
              className={estilos.preencher}
              src={crianca.src}
              poster={crianca.poster}
              rotulo={crianca.rotulo}
            />
          </li>
        ))}
      </ul>
    </FaixaDosNomes>
  );
}

export default Personalizacao;
