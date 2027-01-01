import { useState } from "react";
import useSWR from "swr";
import { pedir } from "components/conta/pedir.js";
import {
  mensagemDaSincronizacao,
  vendaDaApi,
} from "components/vendas/vendas.js";

// A conta sem a permissão de ver as vendas recebe 403 e volta null, para a
// página explicar isso em vez de mostrar um erro. Qualquer outra falha vira
// erro do SWR, que guarda a lista que já tinha chegado.
async function buscarVendas(caminho) {
  const resposta = await pedir(caminho);

  if (resposta.status === 403) {
    return null;
  }

  if (!resposta.ok) {
    throw resposta.corpo;
  }

  return resposta.corpo.map(vendaDaApi);
}

// A lista de vendas, lida de GET /api/v1/orders. Sem `ligado` (a conta ainda
// não chegou), espera.
function useVendas(ligado) {
  const { data, error, mutate } = useSWR(
    ligado ? "/api/v1/orders" : null,
    buscarVendas,
  );
  const [atualizando, setAtualizando] = useState(false);
  const [erroAtualizacao, setErroAtualizacao] = useState(null);
  const [avisoAtualizacao, setAvisoAtualizacao] = useState(null);

  function atualizarVenda(vendaAtualizada) {
    mutate(
      (atuais) =>
        Array.isArray(atuais)
          ? atuais.map((item) =>
              item.id === vendaAtualizada.id ? vendaAtualizada : item,
            )
          : atuais,
      { revalidate: false },
    );
  }

  async function atualizarPedidos(podeGerenciar) {
    if (atualizando) {
      return;
    }

    setAtualizando(true);
    setErroAtualizacao(null);
    setAvisoAtualizacao(null);

    if (!podeGerenciar) {
      try {
        await mutate();
        setAvisoAtualizacao("Lista atualizada.");
      } catch (erroLista) {
        setErroAtualizacao(erroLista);
      } finally {
        setAtualizando(false);
      }
      return;
    }

    const resposta = await pedir("/api/v1/orders/sync", { metodo: "POST" });
    setAtualizando(false);

    if (!resposta.ok) {
      setErroAtualizacao(resposta.corpo);
      return;
    }

    if (Array.isArray(resposta.corpo?.orders)) {
      mutate(resposta.corpo.orders.map(vendaDaApi), { revalidate: false });
    }

    setAvisoAtualizacao(mensagemDaSincronizacao(resposta.corpo?.summary));
  }

  return {
    vendas: data ?? null,
    semPermissao: data === null,
    erro: data === undefined ? error : undefined,
    carregando: data === undefined && !error,
    atualizarVenda,
    atualizando,
    erroAtualizacao,
    avisoAtualizacao,
    atualizarPedidos,
    recarregar: mutate,
  };
}

export default useVendas;
