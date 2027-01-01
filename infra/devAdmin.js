const bcryptjs = require("bcryptjs");

// Conta administradora usada somente em desenvolvimento local (`npm run dev`
// com `DEV_AUTO_ADMIN=true`). Nunca é criada nem usada em produção ou nos testes.
const DEV_ADMIN = {
  username: process.env.DEV_ADMIN_USERNAME || "admin",
  email: process.env.DEV_ADMIN_EMAIL || "admin@superpista.dev",
  password: process.env.DEV_ADMIN_PASSWORD || "admin1234",
  features: [
    "create:session",
    "read:session",
    "update:user",
    "delete:user",
    "read:order:all",
    "update:order:all",
    "manage:access:all",
    "read:user:all",
    "update:user:others",
    "delete:user:others",
  ],
};

const DEV_LOGGED_OUT_COOKIE = "dev_logged_out";

function isDevAutoAdminEnabled() {
  return (
    process.env.NODE_ENV === "development" &&
    !process.env.VERCEL &&
    process.env.DEV_AUTO_ADMIN === "true"
  );
}

async function ensureDevAdminWithQuery(queryFn) {
  if (process.env.NODE_ENV === "production" || process.env.VERCEL) {
    throw new Error(
      "A conta admin automática de dev não pode ser criada em produção.",
    );
  }

  const existing = await queryFn({
    text: `
      SELECT *
      FROM users
      WHERE LOWER(email) = LOWER($1) OR LOWER(username) = LOWER($2)
      LIMIT 1
    ;`,
    values: [DEV_ADMIN.email, DEV_ADMIN.username],
  });

  if (existing.rowCount > 0) {
    const account = existing.rows[0];
    const missingFeatures = DEV_ADMIN.features.filter(
      (feature) => !account.features.includes(feature),
    );

    if (missingFeatures.length === 0) {
      return { user: account, created: false };
    }

    const updated = await queryFn({
      text: `
        UPDATE users
        SET
          features = array_cat(features, $2),
          updated_at = timezone('utc', now())
        WHERE id = $1
        RETURNING *
      ;`,
      values: [account.id, missingFeatures],
    });

    return { user: updated.rows[0], created: false };
  }

  const passwordHash = await bcryptjs.hash(DEV_ADMIN.password, 1);
  const inserted = await queryFn({
    text: `
      INSERT INTO users (
        username,
        email,
        password,
        features,
        privacy_accepted_at
      )
      VALUES ($1, $2, $3, $4, timezone('utc', now()))
      ON CONFLICT DO NOTHING
      RETURNING *
    ;`,
    values: [
      DEV_ADMIN.username,
      DEV_ADMIN.email,
      passwordHash,
      DEV_ADMIN.features,
    ],
  });

  if (inserted.rowCount > 0) {
    return { user: inserted.rows[0], created: true };
  }

  const afterConflict = await queryFn({
    text: `
      SELECT *
      FROM users
      WHERE LOWER(email) = LOWER($1) OR LOWER(username) = LOWER($2)
      LIMIT 1
    ;`,
    values: [DEV_ADMIN.email, DEV_ADMIN.username],
  });

  return { user: afterConflict.rows[0], created: false };
}

module.exports = {
  DEV_ADMIN,
  DEV_LOGGED_OUT_COOKIE,
  isDevAutoAdminEnabled,
  ensureDevAdminWithQuery,
};
