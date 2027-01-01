export const TABULEIROS_OPCOES = [
  { valor: "vermelho", rotulo: "Vermelho" },
  { valor: "amarelo", rotulo: "Amarelo" },
  { valor: "verde", rotulo: "Verde" },
  { valor: "azul", rotulo: "Azul" },
];

export const FILTROS_DE_ACESSO = [
  { rotulo: "Tudo", filtro: null },
  { rotulo: "Ativos", filtro: "active" },
  { rotulo: "Com aparelhos", filtro: "with_devices" },
  { rotulo: "Avulsos", filtro: "manual" },
  { rotulo: "De pedidos", filtro: "order" },
  { rotulo: "Revogados", filtro: "revoked" },
];

export function situacaoDoAcesso(item) {
  if (item?.revoked_at) {
    return { chave: "revoked", rotulo: "Revogado", ativo: false };
  }

  if (item?.order_id) {
    if (item.order_status === "paid") {
      return { chave: "active", rotulo: "Ativo", ativo: true };
    }
    if (item.order_status === "pending") {
      return { chave: "pending", rotulo: "Aguardando pagamento", ativo: false };
    }
    return { chave: "closed", rotulo: "Pedido encerrado", ativo: false };
  }

  return { chave: "active", rotulo: "Ativo", ativo: true };
}

function correspondeABusca(item, termo) {
  const texto = typeof termo === "string" ? termo.trim().toLowerCase() : "";

  if (!texto) {
    return true;
  }

  const dispositivos = Array.isArray(item.devices) ? item.devices : [];
  const campos = [
    item.code,
    item.order_code,
    item.customer_name,
    item.customer_email,
    item.note,
    ...(item.boards || []),
    ...dispositivos.flatMap((d) => [d.device_id, d.username, d.user_email]),
  ];

  return campos.some(
    (valor) => typeof valor === "string" && valor.toLowerCase().includes(texto),
  );
}

export function filtrarAcessos(lista, filtro, termo = "") {
  return lista.filter((item) => {
    const situacao = situacaoDoAcesso(item);

    if (filtro === "active" && !situacao.ativo) {
      return false;
    }
    if (filtro === "with_devices" && (item.devices_count || 0) === 0) {
      return false;
    }
    if (filtro === "manual" && !item.is_manual) {
      return false;
    }
    if (filtro === "order" && item.is_manual) {
      return false;
    }
    if (filtro === "revoked" && situacao.chave !== "revoked") {
      return false;
    }

    return correspondeABusca(item, termo);
  });
}

export function resumirAcessos(lista) {
  let ativos = 0;
  let avulsos = 0;
  let aparelhos = 0;

  for (const item of lista) {
    if (situacaoDoAcesso(item).ativo) {
      ativos += 1;
    }
    if (item.is_manual) {
      avulsos += 1;
    }
    aparelhos += item.devices_count || 0;
  }

  return {
    total: lista.length,
    ativos,
    avulsos,
    aparelhos,
  };
}
