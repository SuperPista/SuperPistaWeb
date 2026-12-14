import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/router";

import landing from "components/landing/landing.module.css";
import estilos from "components/conta/conta.module.css";
import loja from "components/loja/loja.module.css";
import Faixa from "components/landing/Faixa.js";
import Moldura from "components/conta/Moldura.js";
import PaginaDaConta from "components/conta/PaginaDaConta.js";
import Titulo from "components/conta/Titulo.js";
import MeusCodigos from "components/conta/MeusCodigos.js";
import TrocarSenha from "components/conta/TrocarSenha.js";
import BaixarDados from "components/conta/BaixarDados.js";
import ExcluirConta from "components/conta/ExcluirConta.js";
import Icone from "components/midia/Icone.js";
import PainelAdmin from "components/vendas/PainelAdmin.js";
import useConta from "components/conta/useConta.js";
import useVendas from "components/vendas/useVendas.js";
import { LINK_LOGIN } from "components/conta/links.js";

function DadosDaConta({ usuario, aoExcluir }) {
  return (
    <>
      <p className={estilos.boasVindas}>Boas-vindas, {usuario.username}!</p>
      <p className={estilos.explica}>
        Aqui você cuida da sua conta. No aplicativo Super Pista, entre com{" "}
        <strong>{usuario.email}</strong> e a mesma senha do site.
      </p>

      <MeusCodigos />

      <TrocarSenha />

      {/* o que quase ninguém usa fica no pé, em texto, fora do caminho */}
      <div className={estilos.peDaPlaca}>
        <BaixarDados />
        <ExcluirConta usuario={usuario} aoExcluir={aoExcluir} />
      </div>
    </>
  );
}

// Área de quem está logado. Clientes veem códigos do app e configurações da
// conta; administradores já abrem diretamente o painel administrativo aqui.
function Conta() {
  const router = useRouter();
  const { usuario, carregando, sair } = useConta();
  const [excluida, setExcluida] = useState(false);
  const [abaAdmin, setAbaAdmin] = useState("pedidos");
  const ehAdmin = Boolean(
    usuario?.features?.includes("read:order:all") ||
    usuario?.features?.includes("update:order:all"),
  );
  const vendasState = useVendas(ehAdmin);

  useEffect(() => {
    if (!carregando && !usuario && !excluida) {
      router.replace(LINK_LOGIN);
    }
  }, [carregando, usuario, excluida, router]);

  async function aoSair() {
    await sair();
    router.push("/");
  }

  if (excluida) {
    return (
      <PaginaDaConta titulo="Conta excluída" lado={false}>
        <Titulo focar>Conta excluída</Titulo>
        <p className={estilos.explica}>
          Apagamos a sua conta e tudo o que estava ligado a ela. Se um dia
          quiser voltar, é só criar uma conta nova.
        </p>
        <div className={estilos.acoes}>
          <Link className={landing.botao} href="/">
            Voltar ao início
          </Link>
        </div>
      </PaginaDaConta>
    );
  }

  if (!usuario) {
    return (
      <PaginaDaConta titulo="Minha conta" larga>
        <Titulo>Minha conta</Titulo>
        <p className={estilos.explica} role="status">
          Carregando sua conta.
        </p>
      </PaginaDaConta>
    );
  }

  if (ehAdmin) {
    const podeGerenciar = Boolean(
      usuario.features?.includes("update:order:all"),
    );

    return (
      <Moldura titulo="Painel administrativo" classe={loja.pagina}>
        <section className={loja.compraSecao}>
          <div className={landing.container}>
            <div className={loja.adminTopo}>
              <h1 className={loja.tituloDaTela}>
                {abaAdmin === "pedidos"
                  ? "Painel administrativo"
                  : "Minha conta"}
              </h1>
              <button
                className={estilos.botaoTexto}
                type="button"
                onClick={aoSair}
              >
                Sair
              </button>
            </div>

            <div className={loja.adminAbasLinha}>
              {abaAdmin === "pedidos" && (
                <button
                  className={`${loja.filtro} ${loja.botaoAtualizar}`}
                  type="button"
                  disabled={vendasState.atualizando}
                  aria-label={
                    podeGerenciar
                      ? "Atualizar e conferir pendentes"
                      : "Atualizar lista"
                  }
                  title={
                    podeGerenciar
                      ? "Atualizar e conferir pendentes"
                      : "Atualizar lista"
                  }
                  onClick={() => vendasState.atualizarPedidos(podeGerenciar)}
                >
                  <Icone
                    nome="atualizar"
                    tamanho={20}
                    className={
                      vendasState.atualizando ? loja.iconeGirando : undefined
                    }
                  />
                </button>
              )}

              <ul className={loja.filtros} aria-label="Área do painel">
                <li>
                  <button
                    className={loja.filtro}
                    type="button"
                    aria-pressed={abaAdmin === "pedidos"}
                    onClick={() => setAbaAdmin("pedidos")}
                  >
                    Pedidos
                  </button>
                </li>
                <li>
                  <button
                    className={loja.filtro}
                    type="button"
                    aria-pressed={abaAdmin === "conta"}
                    onClick={() => setAbaAdmin("conta")}
                  >
                    Minha conta
                  </button>
                </li>
              </ul>
            </div>

            {abaAdmin === "pedidos" ? (
              <PainelAdmin usuario={usuario} vendasState={vendasState} />
            ) : (
              <div className={`${estilos.placa} ${loja.adminContaPlaca}`}>
                <DadosDaConta
                  usuario={usuario}
                  aoExcluir={() => setExcluida(true)}
                />
              </div>
            )}
          </div>
        </section>
        <Faixa />
      </Moldura>
    );
  }

  return (
    <PaginaDaConta
      titulo="Minha conta"
      larga
      etapaAtual={3}
      rotuloDaEtapa="Próximo passo: use este e-mail e esta senha no aplicativo."
    >
      <div className={estilos.contaTopo}>
        <Titulo>Minha conta</Titulo>
        <button className={estilos.botaoTexto} type="button" onClick={aoSair}>
          Sair
        </button>
      </div>
      {/* "Boas-vindas" e não "bem-vindo": a conta não diz o gênero de ninguém */}
      <DadosDaConta usuario={usuario} aoExcluir={() => setExcluida(true)} />
    </PaginaDaConta>
  );
}

export default Conta;
