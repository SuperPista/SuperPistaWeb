import crypto from "node:crypto";
import database from "infra/database.js";
import emailValidation from "infra/emailValidation.js";
import { NotFoundError, ValidationError } from "infra/errors.js";
import activationCode from "models/activationCode.js";
import {
  ADMIN_UPDATABLE_FIELDS,
  FULFILLMENT_STATUSES,
  updateAdminDetailsById,
} from "models/orderManagement.js";
import {
  combinacaoDeTabuleiros,
  produtoPorSlug,
} from "components/loja/catalogo.js";
import { LIMITE_POR_LINHA, resumirSacola } from "components/loja/sacola.js";
import { conferirDados, formatarCep } from "components/loja/campos.js";
import { ARTIGOS, nomeImprimivel } from "components/nome/regras.js";

// O pedido usa o mesmo catálogo, as mesmas contas e as mesmas conferências
// que as telas da loja (components/loja e components/nome), para o servidor e
// o navegador nunca discordarem do total. A diferença é que aqui o preço que
// vale é o do catálogo, não o que o navegador mandou: ele nem manda preço.

// Para onde o pedido pode ir a partir de cada situação. Pagamento que chega
// depois do prazo ainda conta: o dinheiro entrou.
const TRANSITIONS = {
  paid: ["pending", "expired", "cancelled"],
  refunded: ["paid"],
  expired: ["pending"],
  cancelled: ["pending"],
};

const MANUAL_STATUSES = ["cancelled", "refunded"];

const STATUS_LABELS = {
  pending: "falta pagar",
  paid: "pago",
  expired: "prazo vencido",
  cancelled: "cancelado",
  refunded: "reembolsado",
};

// Bem mais do que uma sacola de verdade tem. Só barra o que não é sacola.
const MAX_LINES = 30;

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

// Letras e números que não se confundem ao ditar por telefone: sem 0, O, 1, I.
const CODE_ALPHABET = "23456789ABCDEFGHJKLMNPQRSTUVWXYZ";

function newCode() {
  let code = "";

  for (let i = 0; i < 6; i += 1) {
    code += CODE_ALPHABET[crypto.randomInt(CODE_ALPHABET.length)];
  }

  return `SP-${code}`;
}

function text(value) {
  return typeof value === "string" ? value.trim().normalize("NFC") : "";
}

function digits(value) {
  return text(value).replace(/\D/g, "");
}

function invalidItems(message, action) {
  return new ValidationError({
    message,
    action: action || "Volte à sacola, confira os itens e tente de novo.",
  });
}

function validateCustomerAndAddress(customer, address) {
  const errors = conferirDados({
    nome: text(customer.name),
    email: text(customer.email),
    celular: text(customer.phone),
    cpf: text(customer.tax_id),
    cep: text(address.zip_code),
    rua: text(address.street),
    numero: text(address.number),
    complemento: text(address.complement),
    bairro: text(address.neighborhood),
    cidade: text(address.city),
    estado: text(address.state),
  });

  const [firstError] = Object.values(errors);

  if (firstError) {
    throw new ValidationError({
      message: firstError,
      action: "Confira os dados de quem recebe e o endereço.",
    });
  }
}

// Cada linha volta no formato da sacola (components/loja/sacola.js), pronta
// para o resumirSacola fazer as contas.
function validateLines(items) {
  if (!Array.isArray(items) || items.length === 0) {
    throw invalidItems("O pedido chegou sem nenhum produto.");
  }

  if (items.length > MAX_LINES) {
    throw invalidItems("O pedido tem produtos demais.");
  }

  return items.map((item) => {
    const produto = produtoPorSlug(item?.slug);

    if (!produto) {
      throw invalidItems("Um dos produtos da sacola não está mais na loja.");
    }

    if (produto.emBreve) {
      throw invalidItems("Um dos produtos da sacola ainda não está à venda.");
    }

    const quantity = item.quantity;

    if (
      !Number.isInteger(quantity) ||
      quantity < 1 ||
      quantity > LIMITE_POR_LINHA
    ) {
      throw invalidItems(
        "A quantidade de um dos produtos não vale.",
        `Cada linha da sacola vai de 1 a ${LIMITE_POR_LINHA} unidades.`,
      );
    }

    let combinacao = null;
    let tabuleirosEsperados = produto.tabuleiros;

    if (item.combination !== undefined && item.combination !== null) {
      const encontrada = combinacaoDeTabuleiros(produto, item.combination);

      if (!encontrada || encontrada.id !== item.combination) {
        throw invalidItems(
          "A combinação de tabuleiros escolhida não existe neste kit.",
        );
      }

      combinacao = encontrada.id;
      tabuleirosEsperados = encontrada.tabuleiros;
    }

    if (Array.isArray(item.child_names)) {
      if (
        !produto.aceitaNome ||
        !Array.isArray(tabuleirosEsperados) ||
        item.child_names.length > tabuleirosEsperados.length
      ) {
        throw invalidItems(
          "Os nomes informados não conferem com os tabuleiros do kit.",
        );
      }

      const nomes = item.child_names.map((entry) => {
        const childName = text(entry?.child_name);

        if (childName === "") {
          return { nome: "", artigo: "" };
        }

        if (!nomeImprimivel(childName) || !ARTIGOS.includes(entry?.article)) {
          throw invalidItems(
            "O nome da criança de um dos produtos não sai na peça.",
          );
        }

        return { nome: childName, artigo: entry.article };
      });

      return {
        slug: produto.slug,
        quantidade: quantity,
        nome: "",
        artigo: "",
        nomes,
        ...(combinacao ? { combinacao } : {}),
      };
    }

    const childName = text(item.child_name);

    if (childName === "") {
      return {
        slug: produto.slug,
        quantidade: quantity,
        nome: "",
        artigo: "",
        ...(combinacao ? { combinacao } : {}),
      };
    }

    if (
      !produto.aceitaNome ||
      !nomeImprimivel(childName) ||
      !ARTIGOS.includes(item.article)
    ) {
      throw invalidItems(
        "O nome da criança de um dos produtos não sai na peça.",
      );
    }

    return {
      slug: produto.slug,
      quantidade: quantity,
      nome: childName,
      artigo: item.article,
    };
  });
}

// Confere o que veio do checkout e monta o pedido, ainda sem gravar: o
// pagamento é aberto antes, porque o pedido só existe com ele.
function prepare(input) {
  const customer = input?.customer || {};
  const address = input?.shipping_address || {};

  validateCustomerAndAddress(customer, address);
  const summary = resumirSacola(validateLines(input?.items));

  return {
    id: crypto.randomUUID(),
    code: newCode(),
    items: summary.itens.map((item) => ({
      slug: item.slug,
      product_name: item.produto.nome,
      child_name: item.nome,
      article: item.artigo,
      ...(item.combinacao ? { combination: item.combinacao } : {}),
      ...(Array.isArray(item.nomes)
        ? {
            child_names: item.nomes.map((entry) => ({
              child_name: entry.nome,
              article: entry.artigo,
            })),
          }
        : {}),
      quantity: item.quantidade,
      unit_price: item.produto.preco,
      amount: item.valor,
    })),
    subtotal: summary.subtotal,
    shipping: summary.frete,
    total: summary.total,
    customer: {
      name: text(customer.name).replace(/\s+/g, " "),
      email: emailValidation.validateFormat(customer.email),
      phone: digits(customer.phone),
      tax_id: digits(customer.tax_id),
    },
    shipping_address: {
      zip_code: formatarCep(text(address.zip_code)),
      street: text(address.street),
      number: text(address.number),
      complement: text(address.complement),
      neighborhood: text(address.neighborhood),
      city: text(address.city),
      state: text(address.state),
    },
  };
}

async function create(prepared, checkout) {
  return database.transaction(async (client) => {
    const results = await client.query({
      text: `
      INSERT INTO
        orders (
          id, code, items, subtotal, shipping, total,
          customer_name, customer_email, customer_phone, customer_tax_id,
          shipping_address, abacatepay_checkout_id, payment_url, dev_mode
        )
      VALUES
        ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14)
      RETURNING
        *
    ;`,
      values: [
        prepared.id,
        prepared.code,
        JSON.stringify(prepared.items),
        prepared.subtotal,
        prepared.shipping,
        prepared.total,
        prepared.customer.name,
        prepared.customer.email,
        prepared.customer.phone,
        prepared.customer.tax_id,
        JSON.stringify(prepared.shipping_address),
        checkout.id,
        checkout.url,
        checkout.devMode,
      ],
    });

    const createdOrder = results.rows[0];
    const createdCodes = await activationCode.createForOrder(
      prepared.id,
      prepared.items,
      client,
    );
    createdOrder.activation_codes = createdCodes;

    return createdOrder;
  });
}

function throwOrderNotFound() {
  throw new NotFoundError({
    message: "O pedido não foi encontrado.",
    action: "Confira o link do pedido.",
  });
}

async function findOneById(id) {
  // Um id fora do formato nem vai ao banco: o Postgres recusaria o UUID com
  // um erro, e a resposta certa é a de pedido que não existe.
  if (typeof id !== "string" || !UUID_REGEX.test(id)) {
    throwOrderNotFound();
  }

  const results = await database.query({
    text: `
      SELECT
        *
      FROM
        orders
      WHERE
        id = $1
      LIMIT
        1
    ;`,
    values: [id],
  });

  if (results.rowCount === 0) {
    throwOrderNotFound();
  }

  const foundOrder = results.rows[0];
  foundOrder.activation_codes = await activationCode.findAllByOrderId(id);

  return foundOrder;
}

async function attachActivationCodes(orders) {
  if (orders.length === 0) {
    return orders;
  }

  const codes = await activationCode.findAllByOrderIds(orders.map((o) => o.id));
  const codesByOrderId = new Map();

  for (const code of codes) {
    if (!codesByOrderId.has(code.order_id)) {
      codesByOrderId.set(code.order_id, []);
    }
    codesByOrderId.get(code.order_id).push(code);
  }

  for (const item of orders) {
    item.activation_codes = codesByOrderId.get(item.id) || [];
  }

  return orders;
}

// Todos os pedidos, do mais novo para o mais antigo, para o painel administrativo.
// Sem paginação: a loja ainda vende pouco, e a lista inteira cabe numa tela.
async function findAll() {
  const results = await database.query(`
    SELECT
      *
    FROM
      orders
    ORDER BY
      created_at DESC
  ;`);

  return attachActivationCodes(results.rows);
}

async function findByStatus(status) {
  const results = await database.query({
    text: `
      SELECT
        *
      FROM
        orders
      WHERE
        status = $1
      ORDER BY
        created_at DESC
    ;`,
    values: [status],
  });

  return attachActivationCodes(results.rows);
}

// Muda a situação do pedido só se ela permitir (TRANSITIONS). Assim o mesmo
// aviso de pagamento chegando duas vezes, ou fora de ordem, não estraga nada.
// Devolve o pedido atualizado, ou null quando não havia o que mudar.
//
// O $2 aparece duas vezes, e sem o cast o Postgres deduz um tipo diferente em
// cada uma e recusa a consulta.
async function transitionByCheckoutId(checkoutId, status) {
  const results = await database.query({
    text: `
      UPDATE
        orders
      SET
        status = $2::varchar,
        paid_at = CASE WHEN $2::varchar = 'paid' THEN timezone('utc', now()) ELSE paid_at END,
        updated_at = timezone('utc', now())
      WHERE
        abacatepay_checkout_id = $1
        AND status = ANY($3)
      RETURNING
        *
    ;`,
    values: [checkoutId, status, TRANSITIONS[status]],
  });

  const updated = results.rows[0];
  if (!updated) return null;
  updated.activation_codes = await activationCode.findAllByOrderId(updated.id);
  return updated;
}

function invalidManualTransition(currentStatus, nextStatus) {
  if (currentStatus === nextStatus) {
    return new ValidationError({
      message:
        nextStatus === "cancelled"
          ? "Este pedido já está cancelado."
          : "Este pedido já está marcado como reembolsado.",
      action: "Atualize a lista de pedidos para ver a situação atual.",
    });
  }

  if (nextStatus === "cancelled" && currentStatus === "paid") {
    return new ValidationError({
      message:
        "Um pedido já pago não pode ser cancelado; marque-o como reembolsado.",
      action: "Use a opção de reembolso para bloquear o código de ativação.",
    });
  }

  if (nextStatus === "refunded" && currentStatus === "pending") {
    return new ValidationError({
      message: "Só é possível marcar como reembolsado um pedido já pago.",
      action: "Para pedidos que ainda aguardam pagamento, use cancelar.",
    });
  }

  return new ValidationError({
    message: `Não é possível mudar um pedido "${STATUS_LABELS[currentStatus] || currentStatus}" para "${STATUS_LABELS[nextStatus] || nextStatus}".`,
    action: "Confira a situação atual do pedido e tente novamente.",
  });
}

// Altera a situação manualmente pelo painel administrativo, sob trava no pedido
// para não sobrescrever um pagamento confirmado no mesmo instante.
async function updateStatusById(id, nextStatus) {
  if (typeof id !== "string" || !UUID_REGEX.test(id)) {
    throwOrderNotFound();
  }

  if (!MANUAL_STATUSES.includes(nextStatus)) {
    throw new ValidationError({
      message:
        "A situação informada não é permitida para alteração administrativa.",
      action: "Informe cancelled ou refunded.",
    });
  }

  const { updated, previousStatus } = await database.transaction(
    async (client) => {
      const existing = await client.query({
        text: "SELECT * FROM orders WHERE id = $1 FOR UPDATE;",
        values: [id],
      });

      if (existing.rowCount === 0) {
        throwOrderNotFound();
      }

      const currentOrder = existing.rows[0];

      if (!TRANSITIONS[nextStatus].includes(currentOrder.status)) {
        throw invalidManualTransition(currentOrder.status, nextStatus);
      }

      const result = await client.query({
        text: `
          UPDATE
            orders
          SET
            status = $2::varchar,
            updated_at = timezone('utc', now())
          WHERE
            id = $1
          RETURNING
            *
        ;`,
        values: [id, nextStatus],
      });

      return {
        updated: result.rows[0],
        previousStatus: currentOrder.status,
      };
    },
  );

  updated.activation_codes = await activationCode.findAllByOrderId(updated.id);

  return {
    order: updated,
    previousStatus,
  };
}

// O que a página do pedido mostra. A compra não pede conta, então quem tem o
// link vê o pedido: por isso o id é um UUID, e e-mail, celular e CPF ficam de
// fora. O link de pagamento só aparece enquanto falta pagar.
function toPublic(order) {
  return {
    id: order.id,
    code: order.code,
    status: order.status,
    fulfillment_status: order.fulfillment_status || "awaiting_production",
    tracking_code: order.tracking_code ?? null,
    tracking_url: order.tracking_url ?? null,
    carrier: order.carrier ?? null,
    shipped_at: order.shipped_at ?? null,
    delivered_at: order.delivered_at ?? null,
    items: order.items,
    subtotal: order.subtotal,
    shipping: order.shipping,
    total: order.total,
    customer_name: order.customer_name,
    shipping_address: order.shipping_address,
    payment_url: order.status === "pending" ? order.payment_url : null,
    dev_mode: order.dev_mode,
    paid_at: order.paid_at,
    created_at: order.created_at,
    activation_codes:
      order.status === "paid"
        ? (order.activation_codes || [])
            .filter((item) => !item.revoked_at)
            .map((item) => ({
              id: item.id,
              code: item.code,
              board: item.board,
              boards: item.boards,
              order_id: item.order_id,
              created_at: item.created_at,
              devices_count: item.devices_count,
            }))
        : [],
  };
}

const order = {
  FULFILLMENT_STATUSES,
  ADMIN_UPDATABLE_FIELDS,
  prepare,
  create,
  findOneById,
  findAll,
  findByStatus,
  transitionByCheckoutId,
  updateStatusById,
  updateAdminDetailsById,
  toPublic,
};

export default order;
