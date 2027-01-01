import database from "infra/database.js";
import emailValidation from "infra/emailValidation.js";
import { NotFoundError, ValidationError } from "infra/errors.js";
import activation from "models/activation.js";
import passwordReset from "models/passwordReset.js";
import session from "models/session.js";

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export const BASE_ACTIVE_FEATURES = [
  "create:session",
  "read:session",
  "update:user",
  "delete:user",
];

export const ROLE_FEATURES = {
  customer: [...BASE_ACTIVE_FEATURES],
  orders_reader: [...BASE_ACTIVE_FEATURES, "read:order:all"],
  admin: [
    ...BASE_ACTIVE_FEATURES,
    "read:order:all",
    "update:order:all",
    "manage:access:all",
    "read:user:all",
    "update:user:others",
    "delete:user:others",
  ],
};

export const VALID_ROLES = Object.keys(ROLE_FEATURES);
const UPDATABLE_FIELDS = ["username", "email", "role", "status"];

function assertValidUserId(userId) {
  if (typeof userId !== "string" || !UUID_REGEX.test(userId)) {
    throw new NotFoundError({
      message: "O usuário informado não foi encontrado.",
      action: "Atualize a lista de usuários e tente novamente.",
    });
  }
}

export function deriveUserStatus(features = []) {
  const list = Array.isArray(features) ? features : [];
  if (
    list.includes("read:activation_token") &&
    !list.includes("create:session")
  ) {
    return "pending";
  }
  if (list.includes("create:session")) {
    return "active";
  }
  return "suspended";
}

export function deriveUserRole(features = []) {
  const list = Array.isArray(features) ? features : [];
  if (
    list.includes("update:order:all") ||
    list.includes("manage:access:all") ||
    list.includes("update:user:others") ||
    list.includes("delete:user:others")
  ) {
    return "admin";
  }
  if (list.includes("read:order:all") || list.includes("read:user:all")) {
    return "orders_reader";
  }
  return "customer";
}

export function featuresForRole(role) {
  if (typeof role !== "string" || !VALID_ROLES.includes(role)) {
    throw new ValidationError({
      message: "O papel informado não é válido.",
      action: `Papéis permitidos: ${VALID_ROLES.join(", ")}.`,
    });
  }
  return [...ROLE_FEATURES[role]];
}

function validateUsername(username) {
  if (typeof username !== "string" || username.trim().length === 0) {
    throw new ValidationError({
      message: "É necessário informar um nome de usuário.",
      action: "Preencha o nome de usuário e tente novamente.",
    });
  }
  const clean = username.trim();
  if (clean.length > 30) {
    throw new ValidationError({
      message: "O nome de usuário deve ter no máximo 30 caracteres.",
      action: "Escolha um nome de usuário mais curto.",
    });
  }
  return clean;
}

// Resolve e valida atualizações administrativas sobre uma conta sem depender
// do banco (reaproveitado pela transação e por testes unitários).
export function resolveAdminUserUpdate({ actorUser, targetUser, input }) {
  if (!input || typeof input !== "object" || Array.isArray(input)) {
    throw new ValidationError({
      message: "Informe ao menos um campo para atualizar o usuário.",
      action: "Revise os dados enviados e tente novamente.",
    });
  }

  const keys = Object.keys(input);
  if (keys.length === 0) {
    throw new ValidationError({
      message: "Informe ao menos um campo para atualizar o usuário.",
      action: "Revise os dados enviados e tente novamente.",
    });
  }

  const unknownFields = keys.filter((key) => !UPDATABLE_FIELDS.includes(key));
  if (unknownFields.length > 0) {
    throw new ValidationError({
      message: `Não é possível atualizar: ${unknownFields.join(", ")}.`,
      action: `Campos permitidos: ${UPDATABLE_FIELDS.join(", ")}.`,
    });
  }

  const isSelf = actorUser?.id === targetUser.id;
  const currentStatus = deriveUserStatus(targetUser.features);
  const currentRole = deriveUserRole(targetUser.features);

  let nextUsername = targetUser.username;
  if ("username" in input) {
    nextUsername = validateUsername(input.username);
  }

  let nextEmail = targetUser.email;
  if ("email" in input) {
    nextEmail = emailValidation.validateFormat(input.email);
  }

  let nextStatus = currentStatus;
  if ("status" in input) {
    const requestedStatus =
      typeof input.status === "string" ? input.status.trim() : "";

    if (requestedStatus !== "active" && requestedStatus !== "suspended") {
      throw new ValidationError({
        message: "A situação informada não é válida.",
        action: 'Informe "active" para ativar ou "suspended" para suspender.',
      });
    }

    if (isSelf && requestedStatus === "suspended") {
      throw new ValidationError({
        message: "Você não pode suspender a própria conta.",
        action: "Use outra conta administradora se precisar desativar esta.",
      });
    }

    nextStatus = requestedStatus;
  }

  let nextRole = currentRole;
  let roleExplicitlyProvided = false;
  if ("role" in input) {
    const requestedRole =
      typeof input.role === "string" ? input.role.trim() : "";
    featuresForRole(requestedRole);

    if (nextStatus !== "active") {
      throw new ValidationError({
        message:
          nextStatus === "suspended"
            ? "Não é possível definir um papel enquanto suspende a conta."
            : "Ative a conta antes de alterar o papel do usuário.",
        action: "Ative a conta primeiro e depois escolha o papel.",
      });
    }

    if (isSelf && requestedRole !== "admin") {
      throw new ValidationError({
        message: "Você não pode remover o próprio acesso administrativo.",
        action:
          "Peça a outra conta administradora para alterar suas permissões.",
      });
    }

    nextRole = requestedRole;
    roleExplicitlyProvided = true;
  }

  let nextFeatures = [...(targetUser.features || [])];
  let shouldExpireSessions = false;

  if (nextStatus === "suspended") {
    nextFeatures = [];
    shouldExpireSessions = true;
  } else if (nextStatus === "active") {
    if (currentStatus !== "active") {
      const targetRole = roleExplicitlyProvided ? nextRole : "customer";
      nextFeatures = featuresForRole(targetRole);
      nextRole = targetRole;
    } else if (roleExplicitlyProvided && nextRole !== currentRole) {
      nextFeatures = featuresForRole(nextRole);
    }
  }

  const changedFields = [];
  if (nextUsername !== targetUser.username) {
    changedFields.push("username");
  }
  if (nextEmail !== targetUser.email) {
    changedFields.push("email");
  }
  if (nextStatus !== currentStatus) {
    changedFields.push("status");
  }
  if (
    nextRole !== currentRole ||
    JSON.stringify(nextFeatures) !== JSON.stringify(targetUser.features || [])
  ) {
    if (!changedFields.includes("role") && nextRole !== currentRole) {
      changedFields.push("role");
    }
    if (!changedFields.includes("status") && nextStatus !== currentStatus) {
      changedFields.push("status");
    }
  }

  return {
    username: nextUsername,
    email: nextEmail,
    features: nextFeatures,
    status: nextStatus,
    role: nextRole,
    shouldExpireSessions,
    changedFields,
  };
}

function enrichUsers(usersRows, ordersRows, codesRows) {
  const ordersByEmail = new Map();
  for (const row of ordersRows) {
    const key = String(row.customer_email || "").toLowerCase();
    if (!ordersByEmail.has(key)) {
      ordersByEmail.set(key, []);
    }
    ordersByEmail.get(key).push({
      id: row.id,
      code: row.code,
      status: row.status,
      fulfillment_status: row.fulfillment_status || "awaiting_production",
      total: row.total,
      created_at: row.created_at,
    });
  }

  const codesByEmail = new Map();
  for (const row of codesRows) {
    const key = String(row.customer_email || "").toLowerCase();
    if (!codesByEmail.has(key)) {
      codesByEmail.set(key, []);
    }
    codesByEmail.get(key).push({
      id: row.id,
      code: row.code,
      board: row.board,
      boards: row.boards,
      order_code: row.order_code,
      is_manual: row.is_manual,
      revoked_at: row.revoked_at,
      devices_count: row.devices_count,
    });
  }

  return usersRows.map((account) => {
    const key = String(account.email || "").toLowerCase();
    const userOrders = ordersByEmail.get(key) || [];
    const userCodes = codesByEmail.get(key) || [];
    const paidOrdersCount = userOrders.filter(
      (item) => item.status === "paid",
    ).length;

    return {
      ...account,
      status: deriveUserStatus(account.features),
      role: deriveUserRole(account.features),
      orders_count: userOrders.length,
      paid_orders_count: paidOrdersCount,
      activation_codes_count: userCodes.length,
      orders: userOrders,
      activation_codes: userCodes,
    };
  });
}

async function listAll() {
  const [usersResult, ordersResult, codesResult] = await Promise.all([
    database.query(`
      SELECT
        u.id,
        u.username,
        u.email,
        u.features,
        u.privacy_accepted_at,
        u.created_at,
        u.updated_at,
        count(s.id)::int AS active_sessions_count
      FROM
        users u
      LEFT JOIN
        sessions s ON s.user_id = u.id AND s.expires_at > NOW()
      GROUP BY
        u.id
      ORDER BY
        u.created_at DESC
    ;`),
    database.query(`
      SELECT
        id,
        code,
        status,
        fulfillment_status,
        total,
        customer_email,
        created_at
      FROM
        orders
      ORDER BY
        created_at DESC
    ;`),
    database.query(`
      SELECT
        ac.id,
        ac.code,
        ac.board,
        ac.boards,
        ac.revoked_at,
        o.code AS order_code,
        (ac.order_id IS NULL) AS is_manual,
        COALESCE(ac.customer_email, o.customer_email) AS customer_email,
        count(acd.id)::int AS devices_count
      FROM
        activation_codes ac
      LEFT JOIN
        orders o ON o.id = ac.order_id
      LEFT JOIN
        activation_code_devices acd ON acd.code_id = ac.id
      WHERE
        (ac.order_id IS NULL AND ac.customer_email IS NOT NULL)
        OR (ac.order_id IS NOT NULL AND o.status = 'paid')
      GROUP BY
        ac.id, o.code, o.customer_email
      ORDER BY
        ac.created_at DESC
    ;`),
  ]);

  return enrichUsers(usersResult.rows, ordersResult.rows, codesResult.rows);
}

async function findOneDetailedById(userId) {
  assertValidUserId(userId);

  const userResult = await database.query({
    text: `
      SELECT
        u.id,
        u.username,
        u.email,
        u.features,
        u.privacy_accepted_at,
        u.created_at,
        u.updated_at,
        count(s.id)::int AS active_sessions_count
      FROM
        users u
      LEFT JOIN
        sessions s ON s.user_id = u.id AND s.expires_at > NOW()
      WHERE
        u.id = $1
      GROUP BY
        u.id
      LIMIT 1
    ;`,
    values: [userId],
  });

  if (userResult.rowCount === 0) {
    throw new NotFoundError({
      message: "O usuário informado não foi encontrado.",
      action: "Atualize a lista de usuários e tente novamente.",
    });
  }

  const account = userResult.rows[0];
  const [ordersResult, codesResult] = await Promise.all([
    database.query({
      text: `
        SELECT
          id,
          code,
          status,
          fulfillment_status,
          total,
          customer_email,
          created_at
        FROM
          orders
        WHERE
          LOWER(customer_email) = LOWER($1)
        ORDER BY
          created_at DESC
      ;`,
      values: [account.email],
    }),
    database.query({
      text: `
        SELECT
          ac.id,
          ac.code,
          ac.board,
          ac.boards,
          ac.revoked_at,
          o.code AS order_code,
          (ac.order_id IS NULL) AS is_manual,
          COALESCE(ac.customer_email, o.customer_email) AS customer_email,
          count(acd.id)::int AS devices_count
        FROM
          activation_codes ac
        LEFT JOIN
          orders o ON o.id = ac.order_id
        LEFT JOIN
          activation_code_devices acd ON acd.code_id = ac.id
        WHERE
          (
            ac.order_id IS NULL
            AND ac.customer_email IS NOT NULL
            AND LOWER(ac.customer_email) = LOWER($1)
          )
          OR (
            ac.order_id IS NOT NULL
            AND o.status = 'paid'
            AND LOWER(o.customer_email) = LOWER($1)
          )
        GROUP BY
          ac.id, o.code, o.customer_email
        ORDER BY
          ac.created_at DESC
      ;`,
      values: [account.email],
    }),
  ]);

  return enrichUsers([account], ordersResult.rows, codesResult.rows)[0];
}

async function updateById(userId, input, actorUser) {
  assertValidUserId(userId);

  const { previousUser, changedFields, shouldExpireSessions } =
    await database.transaction(async (client) => {
      const existing = await client.query({
        text: "SELECT * FROM users WHERE id = $1 FOR UPDATE;",
        values: [userId],
      });

      if (existing.rowCount === 0) {
        throw new NotFoundError({
          message: "O usuário informado não foi encontrado.",
          action: "Atualize a lista de usuários e tente novamente.",
        });
      }

      const currentUser = existing.rows[0];
      const next = resolveAdminUserUpdate({
        actorUser,
        targetUser: currentUser,
        input,
      });

      if (next.username.toLowerCase() !== currentUser.username.toLowerCase()) {
        const dupUsername = await client.query({
          text: "SELECT 1 FROM users WHERE LOWER(username) = LOWER($1) AND id <> $2 LIMIT 1;",
          values: [next.username, userId],
        });
        if (dupUsername.rowCount > 0) {
          throw new ValidationError({
            message: "O username informado já está sendo utilizado.",
            action: "Utilize outro username para realizar esta operação.",
          });
        }
      }

      if (next.email.toLowerCase() !== currentUser.email.toLowerCase()) {
        const dupEmail = await client.query({
          text: "SELECT 1 FROM users WHERE LOWER(email) = LOWER($1) AND id <> $2 LIMIT 1;",
          values: [next.email, userId],
        });
        if (dupEmail.rowCount > 0) {
          throw new ValidationError({
            message: "O email informado já está sendo utilizado.",
            action: "Utilize outro email para realizar esta operação.",
          });
        }
      }

      await client.query({
        text: `
          UPDATE users
          SET
            username = $2,
            email = $3,
            features = $4,
            updated_at = timezone('utc', now())
          WHERE id = $1
        ;`,
        values: [userId, next.username, next.email, next.features],
      });

      return {
        previousUser: currentUser,
        changedFields: next.changedFields,
        shouldExpireSessions: next.shouldExpireSessions,
      };
    });

  let expiredSessionsCount = 0;
  if (shouldExpireSessions) {
    const expired = await session.expireAllByUserId(userId);
    expiredSessionsCount = expired.length;
  }

  const updated = await findOneDetailedById(userId);
  return {
    user: updated,
    previousUser,
    changedFields,
    expiredSessionsCount,
  };
}

async function revokeSessionsById(userId, actorUser) {
  assertValidUserId(userId);

  if (actorUser?.id === userId) {
    throw new ValidationError({
      message: "Para encerrar sua própria sessão, use o botão Sair.",
      action: "Essa ação serve para desconectar outros usuários.",
    });
  }

  const existing = await findOneDetailedById(userId);
  const expired = await session.expireAllByUserId(existing.id);
  const updated = await findOneDetailedById(existing.id);

  return {
    user: updated,
    expiredCount: expired.length,
  };
}

async function sendAccessEmailById(userId, type) {
  assertValidUserId(userId);

  const cleanType = typeof type === "string" ? type.trim() : "";
  if (cleanType !== "activation" && cleanType !== "password_reset") {
    throw new ValidationError({
      message: "Informe qual e-mail deseja enviar ao usuário.",
      action: 'Envie `type` como "activation" ou "password_reset".',
    });
  }

  const target = await findOneDetailedById(userId);

  if (cleanType === "activation") {
    if (target.status !== "pending") {
      throw new ValidationError({
        message: "Esta conta não está aguardando ativação.",
        action: "O link de ativação só se aplica a contas ainda não ativadas.",
      });
    }

    const token = await activation.create(target.id);
    await activation.sendEmailToUser(target, token);
    return { user: target, type: "activation" };
  }

  if (target.status !== "active") {
    throw new ValidationError({
      message: "Só é possível enviar redefinição de senha para contas ativas.",
      action: "Ative ou reative a conta antes de enviar o link de senha.",
    });
  }

  const resetToken = await passwordReset.create(target.id);
  await passwordReset.sendEmailToUser(target, resetToken.token);
  return { user: target, type: "password_reset" };
}

async function deleteById(userId, actorUser) {
  assertValidUserId(userId);

  if (actorUser?.id === userId) {
    throw new ValidationError({
      message: "Você não pode excluir sua própria conta por este painel.",
      action: "Para excluir a própria conta, use a aba Minha conta.",
    });
  }

  const deleted = await database.query({
    text: `
      DELETE FROM users
      WHERE id = $1
      RETURNING id, username, email
    ;`,
    values: [userId],
  });

  if (deleted.rowCount === 0) {
    throw new NotFoundError({
      message: "O usuário informado não foi encontrado.",
      action: "Atualize a lista de usuários e tente novamente.",
    });
  }

  return deleted.rows[0];
}

const userAdmin = {
  BASE_ACTIVE_FEATURES,
  ROLE_FEATURES,
  VALID_ROLES,
  deriveUserStatus,
  deriveUserRole,
  featuresForRole,
  resolveAdminUserUpdate,
  listAll,
  findOneDetailedById,
  updateById,
  revokeSessionsById,
  sendAccessEmailById,
  deleteById,
};

export default userAdmin;
