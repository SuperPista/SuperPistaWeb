export const SITUACAO_DO_USUARIO = {
  active: "Ativo",
  pending: "Aguardando ativação",
  suspended: "Suspenso",
};

export const PAPEL_DO_USUARIO = {
  customer: "Cliente",
  orders_reader: "Leitura de pedidos",
  admin: "Administrador",
};

export const OPCOES_DE_PAPEL = Object.entries(PAPEL_DO_USUARIO).map(
  ([valor, rotulo]) => ({ valor, rotulo }),
);

export const FILTROS_DE_USUARIO = [
  { rotulo: "Todos", filtro: null },
  { rotulo: "Ativos", filtro: "active" },
  { rotulo: "Aguardando ativação", filtro: "pending" },
  { rotulo: "Suspensos", filtro: "suspended" },
  { rotulo: "Admins", filtro: "admin" },
];

function correspondeABusca(usuario, termo) {
  const texto = typeof termo === "string" ? termo.trim().toLowerCase() : "";

  if (!texto) {
    return true;
  }

  const campos = [
    usuario.username,
    usuario.email,
    PAPEL_DO_USUARIO[usuario.role],
    SITUACAO_DO_USUARIO[usuario.status],
  ];

  return campos.some(
    (valor) => typeof valor === "string" && valor.toLowerCase().includes(texto),
  );
}

export function filtrarUsuarios(lista, filtro, termo = "") {
  return lista.filter((usuario) => {
    if (filtro === "active" && usuario.status !== "active") {
      return false;
    }
    if (filtro === "pending" && usuario.status !== "pending") {
      return false;
    }
    if (filtro === "suspended" && usuario.status !== "suspended") {
      return false;
    }
    if (
      filtro === "admin" &&
      usuario.role !== "admin" &&
      usuario.role !== "orders_reader"
    ) {
      return false;
    }

    return correspondeABusca(usuario, termo);
  });
}

export function resumirUsuarios(lista) {
  let ativos = 0;
  let pendentes = 0;
  let suspensos = 0;
  let admins = 0;

  for (const item of lista) {
    if (item.status === "active") {
      ativos += 1;
    } else if (item.status === "pending") {
      pendentes += 1;
    } else if (item.status === "suspended") {
      suspensos += 1;
    }

    if (item.role === "admin" || item.role === "orders_reader") {
      admins += 1;
    }
  }

  return {
    total: lista.length,
    ativos,
    pendentes,
    suspensos,
    admins,
  };
}
