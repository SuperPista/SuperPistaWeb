import { useId, useState } from "react";
import landing from "components/landing/landing.module.css";
import conta from "components/conta/conta.module.css";
import estilos from "components/loja/loja.module.css";
import Aviso from "components/conta/Aviso.js";
import { pedir } from "components/conta/pedir.js";
import useLojaPausada, {
  CAMINHO_LOJA_STATUS,
} from "components/loja/useLojaPausada.js";

// Controle global no topo do painel administrativo para pausar ou reativar todos
// os anúncios e o checkout de compras, com confirmação antes de aplicar.
function ControleDaLoja({ podeGerenciar = false }) {
  const idConfirmacao = useId();
  const { vendasPausadas, carregando, atualizarEstado } = useLojaPausada();
  const [confirmando, setConfirmando] = useState(false);
  const [salvando, setSalvando] = useState(false);
  const [erro, setErro] = useState(null);
  const [aviso, setAviso] = useState(null);

  if (!podeGerenciar) {
    return null;
  }

  const destinoPausar = !vendasPausadas;
  const classesCaixa = vendasPausadas
    ? `${estilos.adminLoja} ${estilos.adminLojaPausada}`
    : estilos.adminLoja;

  async function confirmarAlteracao() {
    if (salvando || carregando) {
      return;
    }

    setSalvando(true);
    setErro(null);
    setAviso(null);

    const resposta = await pedir(CAMINHO_LOJA_STATUS, {
      metodo: "PATCH",
      corpo: { sales_paused: destinoPausar },
    });

    setSalvando(false);

    if (!resposta.ok) {
      setErro(resposta.corpo);
      return;
    }

    atualizarEstado(resposta.corpo, { revalidate: false });
    setConfirmando(false);
    setAviso(
      resposta.corpo.sales_paused
        ? "Todos os anúncios foram pausados. Nenhuma compra pode ser feita até serem reativados."
        : "Todos os anúncios foram ativados novamente.",
    );
  }

  return (
    <section className={classesCaixa} aria-label="Controle dos anúncios">
      <div className={estilos.adminLojaCabeca}>
        <div className={estilos.adminLojaTexto}>
          <h2 className={conta.secaoTitulo}>Anúncios da loja</h2>
          <p role="status">
            {carregando
              ? "Verificando estado atual dos anúncios."
              : vendasPausadas
                ? "Todos os anúncios estão pausados — ninguém consegue comprar no momento."
                : "Anúncios ativos — clientes podem comprar normalmente."}
          </p>
        </div>

        {!confirmando && (
          <button
            className={`${landing.botao} ${landing.botaoCompacto} ${!vendasPausadas ? conta.perigo : ""}`}
            type="button"
            disabled={carregando || salvando}
            onClick={() => {
              setErro(null);
              setAviso(null);
              setConfirmando(true);
            }}
          >
            {vendasPausadas
              ? "Ativar todos os anúncios"
              : "Pausar todos os anúncios"}
          </button>
        )}
      </div>

      <Aviso erro={erro} />

      {aviso && !confirmando && (
        <div className={conta.confirmacao} role="status">
          <p>{aviso}</p>
        </div>
      )}

      {confirmando && (
        <div className={conta.exclusao} aria-labelledby={idConfirmacao}>
          <h3 className={conta.secaoTitulo} id={idConfirmacao}>
            {destinoPausar
              ? "Pausar todos os anúncios?"
              : "Ativar todos os anúncios?"}
          </h3>
          <p>
            {destinoPausar
              ? "Enquanto estiver pausado, ninguém consegue colocar itens no carrinho nem fechar pedidos na loja ou nas landings."
              : "Todos os produtos da loja, landings, carrinho e checkout voltarão a aceitar compras imediatamente."}
          </p>
          <div className={conta.linhaBotoes}>
            <button
              className={`${landing.botao} ${landing.botaoCompacto} ${destinoPausar ? conta.perigo : ""}`}
              type="button"
              disabled={salvando}
              onClick={confirmarAlteracao}
            >
              {salvando
                ? destinoPausar
                  ? "Pausando..."
                  : "Ativando..."
                : destinoPausar
                  ? "Confirmar pausa"
                  : "Confirmar ativação"}
            </button>
            <button
              className={conta.botaoTexto}
              type="button"
              disabled={salvando}
              onClick={() => {
                setConfirmando(false);
                setErro(null);
              }}
            >
              Voltar
            </button>
          </div>
        </div>
      )}
    </section>
  );
}

export default ControleDaLoja;
