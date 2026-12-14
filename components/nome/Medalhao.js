import { memo } from "react";
import estilos from "components/nome/nome.module.css";

// Fundo do espaço do nome conforme o tema do tabuleiro escolhido.
const FUNDOS_DO_TEMA = {
  vermelho: "#ffd100",
  amarelo: "#7de8d8",
  verde: "#b8f2b8",
  azul: "#bfe0ff",
  neutro: "#ffffff",
};

// Largura de cada maiúscula da Archivo 900, em fração do tamanho da fonte.
// Serve para o nome nunca passar da borda do círculo, com M e W ou com I e L.
const LARGURA_DA_LETRA = {
  I: 0.34,
  J: 0.58,
  L: 0.6,
  E: 0.65,
  F: 0.65,
  M: 0.94,
  W: 1.02,
};
const LARGURA_PADRAO = 0.72;

// No tabuleiro as letras saem com cores sortidas. A prévia usa esta ordem para
// o desenho ser sempre o mesmo.
export const CORES_DAS_LETRAS = [
  "#e4002b",
  "#0057d8",
  "#00a94f",
  "#00bcd4",
  "#ffd100",
  "#ff6a00",
  "#8e24aa",
  "#e91e8c",
];

function letraBase(letra) {
  return letra.normalize("NFD").replace(/\p{Diacritic}/gu, "");
}

// Quanto cada letra sobe ou desce em relação à linha do nome, de -1 a 1.
// O sentido alterna a cada letra, então nunca saem duas seguidas do mesmo lado,
// e a intensidade vem da própria letra, então o desenho é sempre o mesmo no
// servidor e no navegador.
function desvioDaLetra(letra, indice) {
  const variacao = ((letra.charCodeAt(0) * 31 + indice * 17) % 7) / 6;
  const sentido = indice % 2 === 0 ? -1 : 1;

  return sentido * (0.35 + variacao * 0.65);
}

// Prévia da área do nome na peça do tabuleiro. O fundo adapta-se ao tema e,
// quando nenhum nome foi digitado, exibe "SEM NOME DEFINIDO" para evitar
// confusão com nomes de exemplo.
function Medalhao({ nome, artigo, corTema = "vermelho" }) {
  const semNome = nome.trim() === "";
  const texto = nome.trim().toUpperCase();
  const letras = [...texto];
  const corFundo =
    FUNDOS_DO_TEMA[String(corTema).toLowerCase()] ?? FUNDOS_DO_TEMA.vermelho;

  // as letras, mais o espaço entre elas e o contorno branco das pontas
  const largura =
    letras.reduce(
      (soma, letra) =>
        soma + (LARGURA_DA_LETRA[letraBase(letra)] ?? LARGURA_PADRAO),
      0,
    ) +
    letras.length * 0.2 +
    0.26;
  const tamanho = Math.min(56, 285 / Math.max(largura, 1));
  const espacamento = tamanho * 0.2;
  const meio = 190 + espacamento / 2;
  const base = 288;

  // dy no SVG é relativo à letra anterior, então guardamos o passo entre elas
  let anterior = 0;
  const desvios = letras.map((letra, indice) => {
    const alvo = desvioDaLetra(letra, indice) * tamanho * 0.12;
    const passo = alvo - anterior;
    anterior = alvo;

    return passo;
  });

  function escreve(cor) {
    return letras.map((letra, indice) => (
      <tspan key={indice} dy={desvios[indice]} fill={cor(indice)}>
        {letra}
      </tspan>
    ));
  }

  const medidas = {
    x: meio,
    y: base,
    fontSize: tamanho,
    fontWeight: 900,
    letterSpacing: espacamento,
    textAnchor: "middle",
    strokeLinejoin: "round",
  };

  return (
    <svg
      className={estilos.medalhao}
      viewBox="0 0 380 380"
      role="img"
      aria-label={
        semNome
          ? "Prévia da peça do tabuleiro sem nome definido"
          : `Prévia da peça do tabuleiro com o nome ${texto}`
      }
    >
      <circle
        cx="190"
        cy="190"
        r="187"
        fill={corFundo}
        stroke="#000"
        strokeWidth="6"
      />
      <image
        href="/landing/logo-super-pista.webp"
        x="95"
        y="44"
        width="190"
        height="123"
      />

      {semNome ? (
        <>
          <text
            x="190"
            y="246"
            fill="#000"
            fontSize="34"
            fontWeight="900"
            letterSpacing="1"
            textAnchor="middle"
          >
            SEM NOME
          </text>
          <text
            x="190"
            y="290"
            fill="#000"
            fontSize="34"
            fontWeight="900"
            letterSpacing="1"
            textAnchor="middle"
          >
            DEFINIDO
          </text>
        </>
      ) : (
        <>
          <text
            x="190"
            y="210"
            fill="#000"
            fontSize="28"
            fontWeight="900"
            letterSpacing="2"
            textAnchor="middle"
          >
            {artigo.toUpperCase()}
          </text>

          <text {...medidas} stroke="#fff" strokeWidth={tamanho * 0.26}>
            {escreve(() => "#fff")}
          </text>
          <text
            {...medidas}
            stroke="#000"
            strokeWidth={tamanho * 0.11}
            paintOrder="stroke"
          >
            {escreve(
              (indice) => CORES_DAS_LETRAS[indice % CORES_DAS_LETRAS.length],
            )}
          </text>
        </>
      )}
    </svg>
  );
}

export default memo(Medalhao);
