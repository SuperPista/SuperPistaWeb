import { pedidoDaApi } from "components/loja/usePedido.js";
import { formatarCelular, formatarCpf } from "components/loja/campos.js";

// O nome de cada situação para quem cuida da loja. A página do pedido fala com
// quem comprou e usa outras palavras (pages/pedido/[id].js).
export const SITUACAO_DA_VENDA = {
  pending: "Falta pagar",
  paid: "Pago",
  expired: "Prazo vencido",
  cancelled: "Cancelado",
  refunded: "Reembolsado",
};

export const ETAPA_DE_PRODUCAO = {
  awaiting_production: "Aguardando produção",
  in_production: "Em produção",
  shipped: "A caminho",
  delivered: "Entregue",
};

export const OPCOES_DE_PRODUCAO = Object.entries(ETAPA_DE_PRODUCAO).map(
  ([valor, rotulo]) => ({ valor, rotulo }),
);

// Os botões que separam a lista. Encerrados são os que não vão para a
// produção: o prazo venceu, o pagamento foi cancelado ou devolvido.
export const FILTROS_DE_VENDA = [
  { rotulo: "Tudo", situacoes: null },
  { rotulo: "Pagos", situacoes: ["paid"] },
  { rotulo: "Falta pagar", situacoes: ["pending"] },
  { rotulo: "Encerrados", situacoes: ["expired", "cancelled", "refunded"] },
];

export const FILTROS_DE_PRODUCAO = [
  { rotulo: "Todas as etapas", etapa: null },
  ...OPCOES_DE_PRODUCAO.map(({ valor, rotulo }) => ({ rotulo, etapa: valor })),
];

function correspondeABusca(venda, termo) {
  const texto = typeof termo === "string" ? termo.trim().toLowerCase() : "";

  if (!texto) {
    return true;
  }

  const digitos = texto.replace(/\D/g, "");
  const campos = [
    venda.codigo,
    venda.comprador?.nome,
    venda.comprador?.email,
    venda.comprador?.cpf,
    venda.cobranca,
    venda.rastreio?.codigo,
    venda.rastreio?.transportadora,
    venda.observacoesInternas,
    ...(venda.codigosAtivacao || []).map((item) => item.code),
  ];

  if (
    campos.some(
      (valor) =>
        typeof valor === "string" && valor.toLowerCase().includes(texto),
    )
  ) {
    return true;
  }

  if (!/[a-z]/i.test(texto) && digitos.length >= 3) {
    const cpfLimpo = String(venda.comprador?.cpf || "").replace(/\D/g, "");
    const celularLimpo = String(venda.comprador?.celular || "").replace(
      /\D/g,
      "",
    );

    return cpfLimpo.includes(digitos) || celularLimpo.includes(digitos);
  }

  return false;
}

export function filtrarVendas(
  vendas,
  situacoes,
  termo = "",
  etapaProducao = null,
) {
  return vendas.filter((venda) => {
    if (situacoes && !situacoes.includes(venda.situacao)) {
      return false;
    }

    if (etapaProducao) {
      const etapaAtual = venda.etapaProducao || "awaiting_production";
      if (venda.situacao !== "paid" || etapaAtual !== etapaProducao) {
        return false;
      }
    }

    return correspondeABusca(venda, termo);
  });
}

// Ação manual disponível no painel administrativo para a situação atual do pedido.
export function acaoManualDaVenda(venda) {
  if (venda?.situacao === "pending") {
    return {
      proximaSituacao: "cancelled",
      rotuloBotao: "Cancelar pedido",
      tituloConfirmacao: "Cancelar este pedido?",
      avisoConfirmacao:
        "O pedido deixa de aceitar pagamento e o código de ativação não será liberado para o cliente.",
      rotuloConfirmar: "Confirmar cancelamento",
      rotuloEmAndamento: "Cancelando...",
    };
  }

  if (venda?.situacao === "paid") {
    return {
      proximaSituacao: "refunded",
      rotuloBotao: "Marcar como reembolsado",
      tituloConfirmacao: "Marcar pedido como reembolsado?",
      avisoConfirmacao:
        "O código de ativação é bloqueado na hora no servidor. Se ainda não estornou o pagamento, faça o estorno também no painel da AbacatePay.",
      rotuloConfirmar: "Confirmar reembolso",
      rotuloEmAndamento: "Reembolsando...",
    };
  }

  return null;
}

// Uma venda de GET /api/v1/orders: o mesmo pedido da página do pedido, com o
// contato de quem comprou, o CPF da nota e o id da cobrança na AbacatePay.
export function vendaDaApi(corpo) {
  return {
    ...pedidoDaApi(corpo),
    comprador: {
      nome: corpo.customer_name,
      email: corpo.customer_email,
      celular: formatarCelular(corpo.customer_phone),
      cpf: formatarCpf(corpo.customer_tax_id),
    },
    cobranca: corpo.abacatepay_checkout_id,
    pagoEm: corpo.paid_at,
    observacoesInternas: corpo.internal_notes || "",
    emailAtivacaoEnviadoEm: corpo.activation_email_sent_at || null,
    emailEnvioEnviadoEm: corpo.shipping_email_sent_at || null,
  };
}

// O dinheiro que entrou: os pedidos pagos e a soma deles. Pedido de teste não
// entra na conta, porque nada foi cobrado, mas é contado à parte.
export function resumirVendas(vendas) {
  const pagas = vendas.filter((venda) => venda.situacao === "paid");
  const deVerdade = pagas.filter((venda) => !venda.deTeste);

  return {
    pagas: deVerdade.length,
    total: deVerdade.reduce((soma, venda) => soma + venda.total, 0),
    pagasDeTeste: pagas.length - deVerdade.length,
  };
}

export function pedidosPagos(quantidade) {
  return quantidade === 1 ? "1 pedido pago" : `${quantidade} pedidos pagos`;
}

export function mensagemDaSincronizacao(summary) {
  const checked = summary?.checked ?? 0;
  const updated = summary?.updated ?? 0;
  const failed = summary?.failed ?? 0;

  if (checked === 0) {
    return "Lista atualizada. Nenhum pedido aguardando pagamento para conferir.";
  }

  const partes = [
    `Lista atualizada: ${checked} ${checked === 1 ? "pedido pendente conferido" : "pedidos pendentes conferidos"}`,
  ];

  if (updated > 0) {
    partes.push(`${updated} ${updated === 1 ? "atualizado" : "atualizados"}`);
  }

  if (failed > 0) {
    partes.push(
      `${failed} ${failed === 1 ? "não pôde ser conferido" : "não puderam ser conferidos"}`,
    );
  }

  return `${partes.join("; ")}.`;
}
