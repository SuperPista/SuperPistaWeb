import database from "infra/database.js";
import { ValidationError } from "infra/errors.js";

const SINGLETON_ID = "default";

function formatStoreStatus(row) {
  return {
    sales_paused: Boolean(row?.sales_paused),
    updated_at: row?.updated_at ?? null,
  };
}

// Estado global de vendas da loja (registro único `default` em `store_settings`).
async function get() {
  const result = await database.query({
    text: `
      SELECT
        sales_paused,
        updated_at
      FROM
        store_settings
      WHERE
        id = $1
      LIMIT 1
    ;`,
    values: [SINGLETON_ID],
  });

  return formatStoreStatus(result.rows[0]);
}

async function isPaused() {
  const current = await get();
  return current.sales_paused;
}

async function setPaused(salesPaused, actorUserId = null) {
  if (typeof salesPaused !== "boolean") {
    throw new ValidationError({
      message: "Informe um valor booleano para pausar ou ativar as vendas.",
      action: "Envie `sales_paused` como `true` ou `false`.",
    });
  }

  const result = await database.query({
    text: `
      INSERT INTO
        store_settings (id, sales_paused, updated_by, updated_at)
      VALUES
        ($1, $2, $3, timezone('utc', now()))
      ON CONFLICT (id) DO UPDATE SET
        sales_paused = EXCLUDED.sales_paused,
        updated_by = EXCLUDED.updated_by,
        updated_at = timezone('utc', now())
      RETURNING
        sales_paused,
        updated_at
    ;`,
    values: [SINGLETON_ID, salesPaused, actorUserId || null],
  });

  return formatStoreStatus(result.rows[0]);
}

const storeStatus = {
  get,
  isPaused,
  setPaused,
};

export default storeStatus;
