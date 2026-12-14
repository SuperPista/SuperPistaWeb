const { withDatabaseClient } = require("./db.js");
const { DEV_ADMIN, ensureDevAdminWithQuery } = require("../devAdmin.js");

withDatabaseClient(async (client) => {
  const { user, created } = await ensureDevAdminWithQuery((queryObject) =>
    client.query(queryObject),
  );

  const acao = created ? "criada" : "pronta";
  console.log(
    `🟢 Conta admin de dev ${acao}: ${user.email} (usuário ${user.username}, senha ${DEV_ADMIN.password})`,
  );
}).catch((error) => {
  console.error("🔴 Falha ao preparar a conta admin de dev:", error);
  process.exit(1);
});
