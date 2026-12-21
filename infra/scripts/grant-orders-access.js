const { withDatabaseClient } = require("./db.js");

// Libera o acesso ao painel administrativo (/admin) para uma conta. O site
// não tem conta de administrador fixa em produção, então quem cuida da loja
// ganha as features por aqui, uma conta de cada vez, pelo e-mail.
//
// A conta precisa estar ativada: a ativação troca a lista inteira de features
// (models/activation.js) e apagaria a que fosse dada antes.
async function grantFeaturesToAccount({
  email,
  features,
  commandName,
  alreadyGrantedMessage,
  grantedMessage,
}) {
  if (!email) {
    console.error(`🔴 Informe o e-mail da conta: ... ${commandName} <e-mail>`);
    process.exit(1);
  }

  await withDatabaseClient(async (client) => {
    const found = await client.query({
      text: "SELECT id, username, features FROM users WHERE LOWER(email) = LOWER($1) LIMIT 1;",
      values: [email],
    });
    const account = found.rows[0];

    if (!account) {
      console.error(`🔴 Nenhuma conta com o e-mail ${email}.`);
      process.exitCode = 1;
      return;
    }

    if (!account.features.includes("read:session")) {
      console.error(
        `🔴 A conta ${account.username} ainda não foi ativada. Ative pelo link do e-mail e rode de novo.`,
      );
      process.exitCode = 1;
      return;
    }

    const missingFeatures = features.filter(
      (feature) => !account.features.includes(feature),
    );

    if (missingFeatures.length === 0) {
      console.log(alreadyGrantedMessage(account.username));
      return;
    }

    await client.query({
      text: "UPDATE users SET features = array_cat(features, $2), updated_at = timezone('utc', now()) WHERE id = $1;",
      values: [account.id, missingFeatures],
    });

    console.log(grantedMessage(account.username));
  });
}

if (require.main === module) {
  grantFeaturesToAccount({
    email: process.argv[2],
    features: ["read:order:all"],
    commandName: "grant-orders-access.js",
    alreadyGrantedMessage: (username) =>
      `🟢 A conta ${username} já vê os pedidos em /conta.`,
    grantedMessage: (username) =>
      `🟢 A conta ${username} agora vê os pedidos em /conta.`,
  }).catch((error) => {
    console.error("🔴 Falha ao liberar os pedidos:", error);
    process.exit(1);
  });
}

module.exports = {
  grantFeaturesToAccount,
};
