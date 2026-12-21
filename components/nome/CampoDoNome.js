import { useId, useState } from "react";
import estilos from "components/nome/nome.module.css";
import { NOME_DE_EXEMPLO } from "components/nome/useNomeDaCrianca.js";
import {
  ARTIGOS,
  LIMITE_DE_LETRAS,
  limparNome,
} from "components/nome/regras.js";

export function RegrasDoNome() {
  return (
    <>
      <p className={estilos.regra}>
        Um nome só, com até {LIMITE_DE_LETRAS} letras de A a Z (com ou sem
        acento), sem números, espaços ou símbolos. Você informa o nome no
        pedido.
      </p>
      <p className={estilos.regra}>
        As letras têm cerca de 3 cm, saem com cores sortidas e podem vir
        alinhadas ou espalhadas para ocupar o círculo.
      </p>
    </>
  );
}

// Campo controlado do nome da criança: quem usa guarda o nome e o artigo com o
// useNomeDaCrianca e passa os mesmos valores para o Medalhao. O campo aceita
// um nome só com letras de A a Z (com ou sem acento), até o limite. Os botões
// ao lado corrigem o "da" ou "do" quando o palpite pelo nome erra, e só ficam
// ativos depois que há um nome escrito.
function CampoDoNome({
  nome,
  artigo,
  aoMudar,
  aoEscolherArtigo,
  rotulo = "Nome da criança",
  mostrarRegras = true,
  empilhado = false,
}) {
  const id = useId();
  const [rascunho, setRascunho] = useState(null);
  const nomeDoCampo =
    rotulo === "Nome da criança" ? "nome-da-crianca" : `${id}-nome`;

  // Durante teclas mortas ou composição IME (como ~ + a para ã), mantemos o
  // rascunho sem filtrar até a composição terminar para não perder o acento.
  function aoDigitar(evento) {
    const valor = evento.target.value;
    if (evento.nativeEvent?.isComposing) {
      setRascunho(valor);
      return;
    }

    setRascunho(null);
    aoMudar(limparNome(valor));
  }

  function aoFinalizarComposicao(evento) {
    setRascunho(null);
    aoMudar(limparNome(evento.target.value));
  }

  const seletorArtigos = (
    <fieldset className={estilos.artigos} disabled={nome === ""}>
      <legend className={estilos.somenteLeitor}>Da ou do antes do nome</legend>
      {ARTIGOS.map((opcao) => (
        <label className={estilos.artigo} key={opcao}>
          <input
            className={estilos.somenteLeitor}
            type="radio"
            name={`${id}-artigo`}
            value={opcao}
            checked={artigo === opcao}
            onChange={() => aoEscolherArtigo(opcao)}
          />
          <span className={estilos.artigoTexto}>{opcao}</span>
        </label>
      ))}
    </fieldset>
  );

  const entrada = (
    <input
      className={estilos.entrada}
      id={id}
      name={nomeDoCampo}
      type="text"
      inputMode="text"
      autoComplete="off"
      spellCheck={false}
      placeholder={NOME_DE_EXEMPLO}
      value={rascunho ?? nome}
      onChange={aoDigitar}
      onCompositionEnd={aoFinalizarComposicao}
      onBlur={() => setRascunho(null)}
    />
  );

  return (
    <div
      className={
        empilhado ? `${estilos.campo} ${estilos.campoEmpilhado}` : estilos.campo
      }
    >
      <label className={estilos.rotulo} htmlFor={id}>
        {rotulo}
      </label>
      {empilhado ? (
        <>
          {seletorArtigos}
          {entrada}
        </>
      ) : (
        <div className={estilos.linha}>
          {seletorArtigos}
          {entrada}
        </div>
      )}
      {mostrarRegras && <RegrasDoNome />}
    </div>
  );
}

export default CampoDoNome;
