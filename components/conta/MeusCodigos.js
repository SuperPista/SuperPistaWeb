import { useState } from "react";
import Link from "next/link";
import useSWR from "swr";
import { tabuleirosDoCodigo } from "components/loja/tabuleirosDoCodigo.js";

import estilos from "components/conta/conta.module.css";
import { pedir } from "components/conta/pedir.js";
import AvisoDoApp from "components/loja/AvisoDoApp.js";
import { LINK_MANUAL } from "components/loja/links.js";

async function buscarAtivacoes(caminho) {
  const resposta = await pedir(caminho);

  if (!resposta.ok) {
    throw resposta.corpo;
  }

  return resposta.corpo;
}

function MeusCodigos() {
  const {
    data: ativacoes,
    error,
    isLoading,
  } = useSWR("/api/v1/user/activations", buscarAtivacoes);
  const [copiado, setCopiado] = useState(null);

  async function copiar(codigo) {
    try {
      await navigator.clipboard.writeText(codigo);
      setCopiado(codigo);
      setTimeout(() => setCopiado(null), 3000);
    } catch {
      // Falha silenciosa de cópia no clipboard
    }
  }

  if (isLoading) {
    return (
      <div className={estilos.campo}>
        <h2 className={estilos.secaoTitulo}>Tabuleiros e códigos do app</h2>
        <p className={estilos.dica}>Buscando seus tabuleiros...</p>
      </div>
    );
  }

  if (error || !Array.isArray(ativacoes) || ativacoes.length === 0) {
    return (
      <div className={estilos.campo}>
        <h2 className={estilos.secaoTitulo}>Tabuleiros e códigos do app</h2>
        <p className={estilos.dica}>
          Quando você comprar na loja, um único código de ativação por pedido
          aparece aqui e libera todos os tabuleiros comprados nele. Cada código
          pode ser usado em até 2 aparelhos Android diferentes (a versão para
          Apple ainda não está disponível e chegará em breve).
        </p>
      </div>
    );
  }

  return (
    <div className={estilos.campo}>
      <h2 className={estilos.secaoTitulo}>Meus tabuleiros e códigos do app</h2>
      <AvisoDoApp variante="amarelo" compacto />
      <p className={estilos.explica}>
        Em novas compras, cada pedido recebe um código para liberar todos os
        tabuleiros comprados nele. Use os códigos abaixo no aplicativo Super
        Pista (disponível para Android na Google Play Store; versão para Apple
        em breve); cada um libera os tabuleiros indicados em até 2 aparelhos:
      </p>

      <ul className={estilos.lista}>
        {ativacoes.map((item) => (
          <li key={item.id} className={estilos.itemCodigo}>
            <div>
              <strong>{tabuleirosDoCodigo(item)}</strong> — Pedido{" "}
              {item.order_code}
              <br />
              <span className={estilos.dica}>
                Aparelhos ativos: {item.devices_count} de 2
              </span>
            </div>
            <div className={estilos.blocoCodigo}>
              <code className={estilos.codigoTexto}>{item.code}</code>
              <button
                className={estilos.botaoTexto}
                type="button"
                onClick={() => copiar(item.code)}
              >
                {copiado === item.code ? "Copiado!" : "Copiar"}
              </button>
            </div>
          </li>
        ))}
      </ul>

      <p className={estilos.dica}>
        <strong>Uso offline:</strong> após ativar no aplicativo, a Realidade
        Aumentada funciona direto no aparelho sem precisar de internet.
        <br />
        <strong>Troca de aparelho:</strong> se você trocar de celular ou tablet
        e atingir o limite de 2 aparelhos, escreva para{" "}
        <a href="mailto:contato@superpista.com">contato@superpista.com</a>{" "}
        informando seu código e transferimos o acesso para o seu novo
        dispositivo.
        <br />
        <strong>Manual do tabuleiro:</strong>{" "}
        <Link className={estilos.link} href={LINK_MANUAL}>
          veja as instruções completas de montagem, requisitos e uso do app
        </Link>
        .
      </p>
    </div>
  );
}

export default MeusCodigos;
