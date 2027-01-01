import database from "infra/database.js";
import emailValidation from "infra/emailValidation.js";
import { NotFoundError, ValidationError } from "infra/errors.js";
import activationCode from "models/activationCode.js";
import { ESTADOS, formatarCep } from "components/loja/campos.js";

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export const FULFILLMENT_STATUSES = [
  "awaiting_production",
  "in_production",
  "shipped",
  "delivered",
];

export const ADMIN_UPDATABLE_FIELDS = [
  "fulfillment_status",
  "tracking_code",
  "tracking_url",
  "carrier",
  "internal_notes",
  "customer_email",
  "shipping_address",
];

function text(value) {
  return typeof value === "string" ? value.trim().normalize("NFC") : "";
}

function digits(value) {
  return text(value).replace(/\D/g, "");
}

function throwOrderNotFound() {
  throw new NotFoundError({
    message: "O pedido não foi encontrado.",
    action: "Confira o link do pedido.",
  });
}

export function validateShippingAddress(address) {
  if (!address || typeof address !== "object" || Array.isArray(address)) {
    throw new ValidationError({
      message: "Informe um endereço de entrega válido.",
      action: "Preencha CEP, rua, número, bairro, cidade e estado.",
    });
  }

  const normalized = {
    zip_code: formatarCep(text(address.zip_code)),
    street: text(address.street),
    number: text(address.number),
    complement: text(address.complement),
    neighborhood: text(address.neighborhood),
    city: text(address.city),
    state: text(address.state).toUpperCase(),
  };

  if (digits(normalized.zip_code).length !== 8) {
    throw new ValidationError({
      message: "O CEP tem 8 números.",
      action: "Confira o endereço de entrega e tente novamente.",
    });
  }
  if (normalized.street === "") {
    throw new ValidationError({
      message: "Escreva a rua ou avenida.",
      action: "Confira o endereço de entrega e tente novamente.",
    });
  }
  if (normalized.number === "") {
    throw new ValidationError({
      message: "Escreva o número, ou s/n.",
      action: "Confira o endereço de entrega e tente novamente.",
    });
  }
  if (normalized.neighborhood === "") {
    throw new ValidationError({
      message: "Escreva o bairro.",
      action: "Confira o endereço de entrega e tente novamente.",
    });
  }
  if (normalized.city === "") {
    throw new ValidationError({
      message: "Escreva a cidade.",
      action: "Confira o endereço de entrega e tente novamente.",
    });
  }
  if (!ESTADOS.includes(normalized.state)) {
    throw new ValidationError({
      message: "Escolha o estado.",
      action: "Confira o endereço de entrega e tente novamente.",
    });
  }

  return normalized;
}

export function normalizeOptionalText(value, { fieldLabel, maxLength }) {
  if (value === null || value === undefined) {
    return null;
  }

  if (typeof value !== "string") {
    throw new ValidationError({
      message: `O campo ${fieldLabel} deve ser um texto.`,
      action: "Revise os dados informados e tente novamente.",
    });
  }

  const clean = text(value);

  if (clean === "") {
    return null;
  }

  if (clean.length > maxLength) {
    throw new ValidationError({
      message: `O campo ${fieldLabel} deve ter no máximo ${maxLength} caracteres.`,
      action: "Reduza o texto informado e tente novamente.",
    });
  }

  return clean;
}

export function normalizeTrackingUrl(value) {
  const clean = normalizeOptionalText(value, {
    fieldLabel: "link de rastreamento",
    maxLength: 500,
  });

  if (clean === null) {
    return null;
  }

  let parsed;
  try {
    parsed = new URL(clean);
  } catch {
    throw new ValidationError({
      message: "O link de rastreamento não é um endereço válido.",
      action: "Informe uma URL completa começando com https:// ou http://.",
    });
  }

  if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
    throw new ValidationError({
      message:
        "O link de rastreamento precisa começar com https:// ou http://.",
      action: "Informe uma URL válida para acompanhar a entrega.",
    });
  }

  return parsed.toString();
}

function sameShippingAddress(a, b) {
  if (!a || !b) {
    return a === b;
  }

  return (
    a.zip_code === b.zip_code &&
    a.street === b.street &&
    a.number === b.number &&
    (a.complement || "") === (b.complement || "") &&
    a.neighborhood === b.neighborhood &&
    a.city === b.city &&
    a.state === b.state
  );
}

// Aplica e valida alterações operacionais sobre o estado atual do pedido sem
// depender do banco (reutilizado pela transação e por testes unitários).
export function resolveAdminOrderUpdate(currentOrder, input) {
  const currentFulfillment =
    currentOrder.fulfillment_status || "awaiting_production";

  let nextFulfillment = currentFulfillment;
  if ("fulfillment_status" in input) {
    const value =
      typeof input.fulfillment_status === "string"
        ? input.fulfillment_status.trim()
        : "";

    if (!FULFILLMENT_STATUSES.includes(value)) {
      throw new ValidationError({
        message: "A etapa de entrega informada não é válida.",
        action:
          "Escolha entre aguardando produção, em produção, a caminho ou entregue.",
      });
    }

    if (value !== "awaiting_production" && currentOrder.status !== "paid") {
      throw new ValidationError({
        message:
          "Só é possível avançar produção, envio ou entrega em pedidos pagos.",
        action: "Confirme o pagamento antes de atualizar a etapa.",
      });
    }

    nextFulfillment = value;
  }

  let nextTrackingCode = currentOrder.tracking_code ?? null;
  if ("tracking_code" in input) {
    nextTrackingCode = normalizeOptionalText(input.tracking_code, {
      fieldLabel: "código de rastreamento",
      maxLength: 64,
    });
    if (nextTrackingCode !== null && currentOrder.status !== "paid") {
      throw new ValidationError({
        message: "Só é possível informar rastreamento para pedidos já pagos.",
        action: "Confirme o pagamento antes de preencher o rastreio.",
      });
    }
  }

  let nextTrackingUrl = currentOrder.tracking_url ?? null;
  if ("tracking_url" in input) {
    nextTrackingUrl = normalizeTrackingUrl(input.tracking_url);
    if (nextTrackingUrl !== null && currentOrder.status !== "paid") {
      throw new ValidationError({
        message: "Só é possível informar rastreamento para pedidos já pagos.",
        action: "Confirme o pagamento antes de preencher o rastreio.",
      });
    }
  }

  let nextCarrier = currentOrder.carrier ?? null;
  if ("carrier" in input) {
    nextCarrier = normalizeOptionalText(input.carrier, {
      fieldLabel: "transportadora",
      maxLength: 64,
    });
    if (nextCarrier !== null && currentOrder.status !== "paid") {
      throw new ValidationError({
        message: "Só é possível informar transportadora para pedidos já pagos.",
        action: "Confirme o pagamento antes de preencher o envio.",
      });
    }
  }

  let nextInternalNotes = currentOrder.internal_notes ?? null;
  if ("internal_notes" in input) {
    nextInternalNotes = normalizeOptionalText(input.internal_notes, {
      fieldLabel: "observações internas",
      maxLength: 2000,
    });
  }

  let nextCustomerEmail = currentOrder.customer_email;
  if ("customer_email" in input) {
    if (currentOrder.status !== "pending" && currentOrder.status !== "paid") {
      throw new ValidationError({
        message: "Não é possível alterar o e-mail de um pedido encerrado.",
        action: "Essa correção só vale para pedidos pendentes ou pagos.",
      });
    }
    nextCustomerEmail = emailValidation.validateFormat(input.customer_email);
  }

  let nextShippingAddress = currentOrder.shipping_address;
  if ("shipping_address" in input) {
    if (currentOrder.status !== "pending" && currentOrder.status !== "paid") {
      throw new ValidationError({
        message: "Não é possível alterar o endereço de um pedido encerrado.",
        action: "Essa correção só vale para pedidos pendentes ou pagos.",
      });
    }
    if (
      currentFulfillment === "shipped" ||
      currentFulfillment === "delivered"
    ) {
      throw new ValidationError({
        message: "Não é possível alterar o endereço de um pedido já enviado.",
        action:
          "Volte a etapa para produção antes de corrigir o endereço, caso ainda não tenha sido despachado.",
      });
    }
    nextShippingAddress = validateShippingAddress(input.shipping_address);
  }

  let nextShippedAt = currentOrder.shipped_at ?? null;
  let nextDeliveredAt = currentOrder.delivered_at ?? null;

  if (nextFulfillment === "shipped") {
    nextShippedAt = nextShippedAt || new Date();
    nextDeliveredAt = null;
  } else if (nextFulfillment === "delivered") {
    nextShippedAt = nextShippedAt || new Date();
    nextDeliveredAt = nextDeliveredAt || new Date();
  } else {
    nextShippedAt = null;
    nextDeliveredAt = null;
  }

  const changedFields = [];
  if (nextFulfillment !== currentFulfillment) {
    changedFields.push("fulfillment_status");
  }
  if (nextTrackingCode !== (currentOrder.tracking_code ?? null)) {
    changedFields.push("tracking_code");
  }
  if (nextTrackingUrl !== (currentOrder.tracking_url ?? null)) {
    changedFields.push("tracking_url");
  }
  if (nextCarrier !== (currentOrder.carrier ?? null)) {
    changedFields.push("carrier");
  }
  if (nextInternalNotes !== (currentOrder.internal_notes ?? null)) {
    changedFields.push("internal_notes");
  }
  if (nextCustomerEmail !== currentOrder.customer_email) {
    changedFields.push("customer_email");
  }
  if (
    !sameShippingAddress(nextShippingAddress, currentOrder.shipping_address)
  ) {
    changedFields.push("shipping_address");
  }

  return {
    fulfillment_status: nextFulfillment,
    tracking_code: nextTrackingCode,
    tracking_url: nextTrackingUrl,
    carrier: nextCarrier,
    internal_notes: nextInternalNotes,
    customer_email: nextCustomerEmail,
    shipping_address: nextShippingAddress,
    shipped_at: nextShippedAt,
    delivered_at: nextDeliveredAt,
    changedFields,
  };
}

// Atualiza etapa operacional, rastreamento, anotações internas ou correções
// pontuais de e-mail e entrega pelo painel administrativo.
export async function updateAdminDetailsById(id, input) {
  if (typeof id !== "string" || !UUID_REGEX.test(id)) {
    throwOrderNotFound();
  }

  if (!input || typeof input !== "object" || Array.isArray(input)) {
    throw new ValidationError({
      message: "Informe ao menos um campo para atualizar o pedido.",
      action: "Revise os dados enviados e tente novamente.",
    });
  }

  const keys = Object.keys(input);

  if (keys.length === 0) {
    throw new ValidationError({
      message: "Informe ao menos um campo para atualizar o pedido.",
      action: "Revise os dados enviados e tente novamente.",
    });
  }

  const unknownFields = keys.filter(
    (field) => !ADMIN_UPDATABLE_FIELDS.includes(field),
  );

  if (unknownFields.length > 0) {
    throw new ValidationError({
      message: `Não é possível atualizar: ${unknownFields.join(", ")}.`,
      action: "Envie apenas os campos administrativos permitidos.",
    });
  }

  const { updated, previousOrder, changedFields } = await database.transaction(
    async (client) => {
      const existing = await client.query({
        text: "SELECT * FROM orders WHERE id = $1 FOR UPDATE;",
        values: [id],
      });

      if (existing.rowCount === 0) {
        throwOrderNotFound();
      }

      const currentOrder = existing.rows[0];
      const next = resolveAdminOrderUpdate(currentOrder, input);

      const result = await client.query({
        text: `
          UPDATE
            orders
          SET
            fulfillment_status = $2,
            tracking_code = $3,
            tracking_url = $4,
            carrier = $5,
            internal_notes = $6,
            customer_email = $7,
            shipping_address = $8,
            shipped_at = $9,
            delivered_at = $10,
            updated_at = timezone('utc', now())
          WHERE
            id = $1
          RETURNING
            *
        ;`,
        values: [
          id,
          next.fulfillment_status,
          next.tracking_code,
          next.tracking_url,
          next.carrier,
          next.internal_notes,
          next.customer_email,
          JSON.stringify(next.shipping_address),
          next.shipped_at,
          next.delivered_at,
        ],
      });

      return {
        updated: result.rows[0],
        previousOrder: currentOrder,
        changedFields: next.changedFields,
      };
    },
  );

  updated.activation_codes = await activationCode.findAllByOrderId(updated.id);

  return {
    order: updated,
    previousOrder,
    changedFields,
  };
}
