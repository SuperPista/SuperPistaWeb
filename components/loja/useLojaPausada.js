import useSWR from "swr";
import { pedir } from "components/conta/pedir.js";

export const CAMINHO_LOJA_STATUS = "/api/v1/store";
export const ROTULO_VENDAS_PAUSADAS = "Vendas pausadas no momento";
export const TITULO_VENDAS_PAUSADAS = "Vendas pausadas no momento";
export const AVISO_VENDAS_PAUSADAS =
  "Todos os anúncios estão temporariamente pausados. Assim que forem reativados pelo administrador, você poderá comprar normalmente.";

async function buscarEstadoDaLoja(caminho) {
  const resposta = await pedir(caminho);

  if (!resposta.ok) {
    throw resposta.corpo;
  }

  return resposta.corpo;
}

// Estado global de vendas lido de GET /api/v1/store. Nas páginas estáticas e
// durante a pré-renderização, assume vendas ativas até o retorno da API,
// enquanto o servidor (POST /api/v1/orders) mantém o bloqueio real no backend.
function useLojaPausada() {
  const { data, error, mutate } = useSWR(
    CAMINHO_LOJA_STATUS,
    buscarEstadoDaLoja,
    {
      revalidateOnFocus: true,
      revalidateOnReconnect: true,
    },
  );

  return {
    vendasPausadas: Boolean(data?.sales_paused),
    atualizadoEm: data?.updated_at ?? null,
    carregando: data === undefined && !error,
    atualizarEstado: mutate,
  };
}

export default useLojaPausada;
