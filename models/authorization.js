import { InternalServerError } from "infra/errors.js";

const availableFeatures = [
  // USER
  "create:user",
  "read:user",
  "read:user:self",
  "read:user:all",
  "update:user",
  "update:user:others",
  "delete:user",
  "delete:user:others",

  // SESSION
  "create:session",
  "read:session",

  // ACTIVATION_TOKEN
  "read:activation_token",

  // MIGRATION
  "create:migration",
  "read:migration",

  // STATUS
  "read:status",
  "read:status:all",

  // ORDER
  "read:order:all",
  "update:order:all",

  // ACCESS
  "manage:access:all",
];

function can(user, feature, resource) {
  validateUser(user);
  validateFeature(feature);

  let authorized = false;

  if (user.features.includes(feature)) {
    authorized = true;
  }

  if (feature === "update:user" && resource) {
    authorized = false;

    if (user.id === resource.id || can(user, "update:user:others")) {
      authorized = true;
    }
  }

  if (feature === "delete:user" && resource) {
    authorized = false;

    if (user.id === resource.id || can(user, "delete:user:others")) {
      authorized = true;
    }
  }

  return authorized;
}

function filterOutput(user, feature, resource) {
  validateUser(user);
  validateFeature(feature);
  validateResource(resource);

  if (feature === "read:user") {
    // Sem `features`: esta é a visão de um usuário sobre outro, e a lista de
    // features é o mapa de privilégios da conta. Quem precisa dela para a
    // própria conta tem o ramo `read:user:self`.
    return {
      id: resource.id,
      username: resource.username,
      created_at: resource.created_at,
      updated_at: resource.updated_at,
    };
  }

  if (feature === "read:user:self") {
    if (user.id === resource.id) {
      return {
        id: resource.id,
        username: resource.username,
        email: resource.email,
        features: resource.features,
        created_at: resource.created_at,
        updated_at: resource.updated_at,
      };
    }
  }

  if (feature === "read:user:all") {
    return Array.isArray(resource)
      ? resource.map(formatAdminUser)
      : formatAdminUser(resource);
  }

  if (feature === "read:session") {
    if (user.id === resource.user_id) {
      return {
        id: resource.id,
        token: resource.token,
        user_id: resource.user_id,
        created_at: resource.created_at,
        updated_at: resource.updated_at,
        expires_at: resource.expires_at,
      };
    }
  }

  if (feature === "read:activation_token") {
    return {
      id: resource.id,
      user_id: resource.user_id,
      created_at: resource.created_at,
      updated_at: resource.updated_at,
      expires_at: resource.expires_at,
      used_at: resource.used_at,
    };
  }

  if (feature === "read:migration") {
    return resource.map((migration) => {
      return {
        path: migration.path,
        name: migration.name,
        timestamp: migration.timestamp,
      };
    });
  }

  if (feature === "read:status") {
    const output = {
      updated_at: resource.updated_at,
      dependencies: {
        database: {
          max_connections: resource.dependencies.database.max_connections,
          opened_connections: resource.dependencies.database.opened_connections,
        },
      },
    };

    if (can(user, "read:status:all")) {
      output.dependencies.database.version =
        resource.dependencies.database.version;
    }

    return output;
  }

  // A lista de vendas de quem cuida da loja: além do que a página do pedido
  // mostra, o contato e o CPF de quem comprou, para entregar e emitir a nota.
  // O link de pagamento fica de fora: ele é de quem compra.
  if (feature === "read:order:all") {
    return resource.map(formatAdminOrder);
  }

  if (feature === "update:order:all") {
    return Array.isArray(resource)
      ? resource.map(formatAdminOrder)
      : formatAdminOrder(resource);
  }
}

function formatAdminUser(account) {
  return {
    id: account.id,
    username: account.username,
    email: account.email,
    features: account.features || [],
    status: account.status,
    role: account.role,
    active_sessions_count: account.active_sessions_count ?? 0,
    orders_count: account.orders_count ?? 0,
    paid_orders_count: account.paid_orders_count ?? 0,
    activation_codes_count: account.activation_codes_count ?? 0,
    orders: account.orders || [],
    activation_codes: account.activation_codes || [],
    privacy_accepted_at: account.privacy_accepted_at ?? null,
    created_at: account.created_at,
    updated_at: account.updated_at,
  };
}

function formatAdminOrder(order) {
  return {
    id: order.id,
    code: order.code,
    status: order.status,
    fulfillment_status: order.fulfillment_status || "awaiting_production",
    tracking_code: order.tracking_code ?? null,
    tracking_url: order.tracking_url ?? null,
    carrier: order.carrier ?? null,
    internal_notes: order.internal_notes ?? null,
    shipped_at: order.shipped_at ?? null,
    delivered_at: order.delivered_at ?? null,
    activation_email_sent_at: order.activation_email_sent_at ?? null,
    shipping_email_sent_at: order.shipping_email_sent_at ?? null,
    items: order.items,
    subtotal: order.subtotal,
    shipping: order.shipping,
    total: order.total,
    customer_name: order.customer_name,
    customer_email: order.customer_email,
    customer_phone: order.customer_phone,
    customer_tax_id: order.customer_tax_id,
    shipping_address: order.shipping_address,
    abacatepay_checkout_id: order.abacatepay_checkout_id,
    dev_mode: order.dev_mode,
    paid_at: order.paid_at,
    created_at: order.created_at,
    updated_at: order.updated_at,
    activation_codes: order.activation_codes || [],
  };
}

function validateUser(user) {
  if (!user || !user.features) {
    throw new InternalServerError({
      cause: "É necessário fornecer `user` no model `authorization`.",
    });
  }
}

function validateFeature(feature) {
  if (!feature || !availableFeatures.includes(feature)) {
    throw new InternalServerError({
      cause:
        "É necessário fornecer uma `feature` conhecida no model `authorization`.",
    });
  }
}

function validateResource(resource) {
  if (!resource) {
    throw new InternalServerError({
      cause:
        "É necessário fornecer um `resource` em `authorization.filterOutput()`.",
    });
  }
}

const authorization = {
  can,
  filterOutput,
};

export default authorization;
