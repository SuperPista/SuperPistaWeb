const { grantFeaturesToAccount } = require("./grant-orders-access.js");

grantFeaturesToAccount({
  email: process.argv[2],
  features: [
    "read:order:all",
    "update:order:all",
    "manage:access:all",
    "read:user:all",
    "update:user:others",
    "delete:user:others",
  ],
  commandName: "grant-admin-access.js",
  alreadyGrantedMessage: (username) =>
    `🟢 A conta ${username} já tem acesso completo ao painel admin em /conta.`,
  grantedMessage: (username) =>
    `🟢 A conta ${username} agora tem acesso completo ao painel admin em /conta.`,
}).catch((error) => {
  console.error("🔴 Falha ao liberar o painel administrativo:", error);
  process.exit(1);
});
