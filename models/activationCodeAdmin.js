import crypto from "node:crypto";
import database from "infra/database.js";
import emailValidation from "infra/emailValidation.js";
import { NotFoundError, ValidationError } from "infra/errors.js";
import activationCode from "models/activationCode.js";

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const MAX_NOTE_LENGTH = 500;
const UPDATABLE_FIELDS = ["revoked", "boards", "customer_email", "note"];

function assertValidUuid(value, message) {
  if (typeof value !== "string" || !UUID_REGEX.test(value)) {
    throw new NotFoundError({
      message,
      action: "Confira o identificador informado e tente novamente.",
    });
  }
}

export function normalizeBoards(boards) {
  if (!Array.isArray(boards) || boards.length === 0) {
    throw new ValidationError({
      message: "Escolha ao menos um tabuleiro para o código.",
      action: `Tabuleiros aceitos: ${activationCode.VALID_BOARDS.join(", ")}.`,
    });
  }

  const normalized = [];

  for (const raw of boards) {
    const value = typeof raw === "string" ? raw.trim().toLowerCase() : "";
    if (!activationCode.VALID_BOARDS.includes(value)) {
      throw new ValidationError({
        message: "Um dos tabuleiros informados não é válido.",
        action: `Tabuleiros aceitos: ${activationCode.VALID_BOARDS.join(", ")}.`,
      });
    }
    if (!normalized.includes(value)) {
      normalized.push(value);
    }
  }

  return normalized;
}

export function normalizeOptionalEmail(value) {
  if (value === null || value === undefined) {
    return null;
  }

  if (typeof value !== "string") {
    throw new ValidationError({
      message: "Informe o e-mail do cliente como texto.",
      action: "Revise o e-mail informado e tente novamente.",
    });
  }

  const clean = value.trim();
  if (clean === "") {
    return null;
  }

  return emailValidation.validateFormat(clean);
}

export function normalizeOptionalNote(value) {
  if (value === null || value === undefined) {
    return null;
  }

  if (typeof value !== "string") {
    throw new ValidationError({
      message: "A observação deve ser um texto.",
      action: "Revise a observação informada e tente novamente.",
    });
  }

  const clean = value.trim().normalize("NFC");
  if (clean === "") {
    return null;
  }

  if (clean.length > MAX_NOTE_LENGTH) {
    throw new ValidationError({
      message: `A observação deve ter no máximo ${MAX_NOTE_LENGTH} caracteres.`,
      action: "Reduza o texto informado e tente novamente.",
    });
  }

  return clean;
}

export function validateManualCodeInput(input) {
  if (!input || typeof input !== "object" || Array.isArray(input)) {
    throw new ValidationError({
      message: "Informe os tabuleiros do código de ativação.",
      action: "Selecione ao menos um tabuleiro para gerar o código.",
    });
  }

  return {
    boards: normalizeBoards(input.boards),
    customer_email: normalizeOptionalEmail(input.customer_email),
    note: normalizeOptionalNote(input.note),
  };
}

export function resolveAdminCodeUpdate(currentCode, input) {
  if (!input || typeof input !== "object" || Array.isArray(input)) {
    throw new ValidationError({
      message: "Informe ao menos um campo para atualizar o código.",
      action: "Revise os dados enviados e tente novamente.",
    });
  }

  const keys = Object.keys(input);
  if (keys.length === 0) {
    throw new ValidationError({
      message: "Informe ao menos um campo para atualizar o código.",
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

  const isManual = !currentCode.order_id;
  let nextBoards = currentCode.boards;
  let nextCustomerEmail = currentCode.customer_email ?? null;
  let nextNote = currentCode.note ?? null;
  let nextRevokedAt = currentCode.revoked_at ?? null;

  if ("boards" in input) {
    if (!isManual) {
      throw new ValidationError({
        message:
          "Os tabuleiros de um código vinculado a pedido não podem ser alterados.",
        action:
          "Gere um código avulso para liberar tabuleiros adicionais ao cliente.",
      });
    }
    nextBoards = normalizeBoards(input.boards);
  }

  if ("customer_email" in input) {
    if (!isManual) {
      throw new ValidationError({
        message:
          "O e-mail de um código de pedido segue o e-mail do próprio pedido.",
        action: "Corrija o e-mail no cartão do pedido na aba Pedidos.",
      });
    }
    nextCustomerEmail = normalizeOptionalEmail(input.customer_email);
  }

  if ("note" in input) {
    nextNote = normalizeOptionalNote(input.note);
  }

  if ("revoked" in input) {
    if (typeof input.revoked !== "boolean") {
      throw new ValidationError({
        message: "Informe `revoked` como verdadeiro ou falso.",
        action: "Use `true` para revogar ou `false` para reativar.",
      });
    }
    nextRevokedAt = input.revoked ? nextRevokedAt || new Date() : null;
  }

  const changedFields = [];
  if (JSON.stringify(nextBoards) !== JSON.stringify(currentCode.boards)) {
    changedFields.push("boards");
  }
  if (nextCustomerEmail !== (currentCode.customer_email ?? null)) {
    changedFields.push("customer_email");
  }
  if (nextNote !== (currentCode.note ?? null)) {
    changedFields.push("note");
  }
  if (Boolean(nextRevokedAt) !== Boolean(currentCode.revoked_at)) {
    changedFields.push("revoked");
  }

  return {
    board: nextBoards[0],
    boards: nextBoards,
    customer_email: nextCustomerEmail,
    note: nextNote,
    revoked_at: nextRevokedAt,
    changedFields,
  };
}

const DETAILED_SELECT = `
  SELECT
    ac.id,
    ac.code,
    ac.board,
    ac.boards,
    ac.order_id,
    ac.note,
    ac.revoked_at,
    ac.created_at,
    o.code AS order_code,
    o.status AS order_status,
    o.customer_name,
    COALESCE(ac.customer_email, o.customer_email) AS customer_email,
    (ac.order_id IS NULL) AS is_manual,
    count(acd.id)::int AS devices_count,
    COALESCE(
      json_agg(
        json_build_object(
          'id', acd.id,
          'device_id', acd.device_id,
          'user_id', acd.user_id,
          'username', u.username,
          'user_email', u.email,
          'created_at', acd.created_at
        )
        ORDER BY acd.created_at ASC
      ) FILTER (WHERE acd.id IS NOT NULL),
      '[]'::json
    ) AS devices
  FROM
    activation_codes ac
  LEFT JOIN
    orders o ON o.id = ac.order_id
  LEFT JOIN
    activation_code_devices acd ON acd.code_id = ac.id
  LEFT JOIN
    users u ON u.id = acd.user_id
`;

async function listAll() {
  const result = await database.query(`
    ${DETAILED_SELECT}
    GROUP BY
      ac.id, o.code, o.status, o.customer_name, o.customer_email
    ORDER BY
      ac.created_at DESC
  ;`);

  return result.rows;
}

async function findOneDetailedById(id, client = database) {
  assertValidUuid(id, "O código de ativação não foi encontrado.");

  const result = await client.query({
    text: `
      ${DETAILED_SELECT}
      WHERE
        ac.id = $1
      GROUP BY
        ac.id, o.code, o.status, o.customer_name, o.customer_email
      LIMIT 1
    ;`,
    values: [id],
  });

  if (result.rowCount === 0) {
    throw new NotFoundError({
      message: "O código de ativação não foi encontrado.",
      action: "Atualize a lista de acessos e tente novamente.",
    });
  }

  return result.rows[0];
}

async function createManual(input) {
  const validated = validateManualCodeInput(input);

  for (let attempt = 0; attempt < 5; attempt += 1) {
    const id = crypto.randomUUID();
    const result = await database.query({
      text: `
        INSERT INTO activation_codes (
          id, code, board, boards, order_id, customer_email, note
        )
        VALUES ($1, $2, $3, $4, NULL, $5, $6)
        ON CONFLICT (code) DO NOTHING
        RETURNING id
      ;`,
      values: [
        id,
        activationCode.newCodeString(),
        validated.boards[0],
        validated.boards,
        validated.customer_email,
        validated.note,
      ],
    });

    if (result.rowCount > 0) {
      return findOneDetailedById(result.rows[0].id);
    }
  }

  throw new Error("Não foi possível gerar um código de ativação único.");
}

async function updateById(id, input) {
  assertValidUuid(id, "O código de ativação não foi encontrado.");

  const { previous, changedFields } = await database.transaction(
    async (client) => {
      const existing = await client.query({
        text: "SELECT * FROM activation_codes WHERE id = $1 FOR UPDATE;",
        values: [id],
      });

      if (existing.rowCount === 0) {
        throw new NotFoundError({
          message: "O código de ativação não foi encontrado.",
          action: "Atualize a lista de acessos e tente novamente.",
        });
      }

      const currentCode = existing.rows[0];
      const next = resolveAdminCodeUpdate(currentCode, input);

      await client.query({
        text: `
          UPDATE activation_codes
          SET
            board = $2,
            boards = $3,
            customer_email = $4,
            note = $5,
            revoked_at = $6
          WHERE id = $1
        ;`,
        values: [
          id,
          next.board,
          next.boards,
          next.customer_email,
          next.note,
          next.revoked_at,
        ],
      });

      return {
        previous: currentCode,
        changedFields: next.changedFields,
      };
    },
  );

  const updated = await findOneDetailedById(id);
  return {
    code: updated,
    previous,
    changedFields,
  };
}

async function removeDevice(codeId, deviceRecordId) {
  assertValidUuid(codeId, "O código de ativação não foi encontrado.");
  assertValidUuid(deviceRecordId, "O aparelho informado não foi encontrado.");

  const removedDevice = await database.transaction(async (client) => {
    const existing = await client.query({
      text: "SELECT id FROM activation_codes WHERE id = $1 FOR UPDATE;",
      values: [codeId],
    });

    if (existing.rowCount === 0) {
      throw new NotFoundError({
        message: "O código de ativação não foi encontrado.",
        action: "Atualize a lista de acessos e tente novamente.",
      });
    }

    const deleted = await client.query({
      text: `
        DELETE FROM activation_code_devices
        WHERE id = $1 AND code_id = $2
        RETURNING id, code_id, device_id, user_id, created_at
      ;`,
      values: [deviceRecordId, codeId],
    });

    if (deleted.rowCount === 0) {
      throw new NotFoundError({
        message: "O aparelho informado não está vinculado a este código.",
        action: "Atualize a lista para conferir os aparelhos ativos.",
      });
    }

    return deleted.rows[0];
  });

  const updated = await findOneDetailedById(codeId);
  return {
    code: updated,
    removedDevice,
  };
}

const activationCodeAdmin = {
  listAll,
  findOneDetailedById,
  createManual,
  updateById,
  removeDevice,
  validateManualCodeInput,
  resolveAdminCodeUpdate,
};

export default activationCodeAdmin;
