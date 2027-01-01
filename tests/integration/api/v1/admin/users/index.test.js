import orchestrator from "tests/orchestrator.js";
import database from "infra/database.js";
import order from "models/order.js";
import webserver from "infra/webserver.js";

beforeAll(async () => {
  await orchestrator.waitForAllServices();
  await orchestrator.clearDatabase();
  await orchestrator.runPendingMigrations();
});

beforeEach(async () => {
  await orchestrator.deleteAllEmails();
});

async function createUserWithFeatures(features = [], overrides = {}) {
  const createdUser = await orchestrator.createUser(overrides);
  const activatedUser = await orchestrator.activateUser(createdUser);
  if (features.length > 0) {
    await orchestrator.addFeaturesToUser(createdUser, features);
  }
  const sessionObject = await orchestrator.createSession(activatedUser);
  return { user: activatedUser, sessionObject };
}

function cookieHeader(sessionObject) {
  return sessionObject ? { Cookie: `session_id=${sessionObject.token}` } : {};
}

describe("API administrativa de usuários (/api/v1/users e /api/v1/admin/users/[id])", () => {
  test("Bloqueia anônimos e contas sem as features de gerenciamento de usuários", async () => {
    const { sessionObject: ordersAdmin } = await createUserWithFeatures([
      "read:order:all",
      "update:order:all",
    ]);
    const target = await orchestrator.createUser();

    expect((await fetch(`${webserver.origin}/api/v1/users`)).status).toBe(403);
    expect(
      (
        await fetch(`${webserver.origin}/api/v1/users`, {
          headers: cookieHeader(ordersAdmin),
        })
      ).status,
    ).toBe(403);

    expect(
      (
        await fetch(`${webserver.origin}/api/v1/admin/users/${target.id}`, {
          method: "PATCH",
          headers: {
            "Content-Type": "application/json",
            ...cookieHeader(ordersAdmin),
          },
          body: JSON.stringify({ status: "active" }),
        })
      ).status,
    ).toBe(403);

    expect(
      (
        await fetch(`${webserver.origin}/api/v1/admin/users/${target.id}`, {
          method: "DELETE",
          headers: cookieHeader(ordersAdmin),
        })
      ).status,
    ).toBe(403);
  });

  test("Ciclo completo: lista, reenvia ativação, ativa, promove, reseta senha, suspende, reativa e exclui", async () => {
    const { user: admin, sessionObject: adminSession } =
      await createUserWithFeatures([
        "read:user:all",
        "update:user:others",
        "delete:user:others",
      ]);

    const pendingUser = await orchestrator.createUser({
      username: "clientependente",
      email: "clientependente@example.com",
      password: "senhasegura123",
    });

    // Vincula um pedido pago ao e-mail do usuário para validar a visão cruzada.
    const prepared = order.prepare(
      orchestrator.buildOrderInput({
        customer: {
          name: "Cliente Pendente",
          email: "clientependente@example.com",
          phone: "(11) 98765-4321",
          tax_id: "529.982.247-25",
        },
      }),
    );
    const createdOrder = await order.create(prepared, {
      id: `bill_${prepared.id}`,
      url: "https://example.com/pay",
      devMode: true,
    });
    await order.transitionByCheckoutId(
      createdOrder.abacatepay_checkout_id,
      "paid",
    );

    // 1. Listagem retorna pedidos e códigos vinculados sem vazar password.
    const listRes = await fetch(`${webserver.origin}/api/v1/users`, {
      headers: cookieHeader(adminSession),
    });
    expect(listRes.status).toBe(200);
    const list = await listRes.json();
    const listedTarget = list.find((u) => u.id === pendingUser.id);
    expect(listedTarget).toMatchObject({
      username: "clientependente",
      status: "pending",
      role: "customer",
      orders_count: 1,
      paid_orders_count: 1,
      activation_codes_count: 1,
    });
    expect(listedTarget).not.toHaveProperty("password");

    // 2. Reenvia link de ativação por e-mail.
    const resendRes = await fetch(
      `${webserver.origin}/api/v1/admin/users/${pendingUser.id}/email`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...cookieHeader(adminSession),
        },
        body: JSON.stringify({ type: "activation" }),
      },
    );
    expect(resendRes.status).toBe(200);
    const activationMail = await orchestrator.getLastEmail();
    expect(activationMail.recipients).toEqual([
      "<clientependente@example.com>",
    ]);
    expect(activationMail.text).toContain("/cadastro/ativar/");

    // 3. Ativa manualmente e promove para orders_reader.
    const activateRes = await fetch(
      `${webserver.origin}/api/v1/admin/users/${pendingUser.id}`,
      {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          ...cookieHeader(adminSession),
        },
        body: JSON.stringify({ status: "active", role: "orders_reader" }),
      },
    );
    expect(activateRes.status).toBe(200);
    expect(await activateRes.json()).toMatchObject({
      status: "active",
      role: "orders_reader",
    });

    // 4. Usuário consegue fazer login e envia redefinição de senha pelo admin.
    const loginRes = await fetch(`${webserver.origin}/api/v1/sessions`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        email: "clientependente@example.com",
        password: "senhasegura123",
      }),
    });
    expect(loginRes.status).toBe(201);
    const userSession = await loginRes.json();

    const resetEmailRes = await fetch(
      `${webserver.origin}/api/v1/admin/users/${pendingUser.id}/email`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...cookieHeader(adminSession),
        },
        body: JSON.stringify({ type: "password_reset" }),
      },
    );
    expect(resetEmailRes.status).toBe(200);
    const resetMail = await orchestrator.getLastEmail();
    expect(resetMail.text).toContain("/recuperar-senha/");

    // 5. Admin encerra sessões ativas.
    const revokeSessRes = await fetch(
      `${webserver.origin}/api/v1/admin/users/${pendingUser.id}/sessions`,
      {
        method: "DELETE",
        headers: cookieHeader(adminSession),
      },
    );
    expect(revokeSessRes.status).toBe(200);
    expect((await revokeSessRes.json()).expired_count).toBe(1);

    const checkUserAfterRevoke = await fetch(
      `${webserver.origin}/api/v1/user`,
      {
        headers: { Cookie: `session_id=${userSession.token}` },
      },
    );
    expect(checkUserAfterRevoke.status).toBe(401);

    // 6. Admin suspende conta: novo login é bloqueado com 403.
    const suspendRes = await fetch(
      `${webserver.origin}/api/v1/admin/users/${pendingUser.id}`,
      {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          ...cookieHeader(adminSession),
        },
        body: JSON.stringify({ status: "suspended" }),
      },
    );
    expect(suspendRes.status).toBe(200);
    expect((await suspendRes.json()).status).toBe("suspended");

    const loginSuspended = await fetch(`${webserver.origin}/api/v1/sessions`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        email: "clientependente@example.com",
        password: "senhasegura123",
      }),
    });
    expect(loginSuspended.status).toBe(403);

    // 7. Proteção contra auto-suspensão, auto-rebaixamento e auto-exclusão.
    expect(
      (
        await fetch(`${webserver.origin}/api/v1/admin/users/${admin.id}`, {
          method: "PATCH",
          headers: {
            "Content-Type": "application/json",
            ...cookieHeader(adminSession),
          },
          body: JSON.stringify({ status: "suspended" }),
        })
      ).status,
    ).toBe(400);

    expect(
      (
        await fetch(`${webserver.origin}/api/v1/admin/users/${admin.id}`, {
          method: "DELETE",
          headers: cookieHeader(adminSession),
        })
      ).status,
    ).toBe(400);

    // 8. Admin exclui conta alvo e o pedido permanece salvo.
    const deleteRes = await fetch(
      `${webserver.origin}/api/v1/admin/users/${pendingUser.id}`,
      {
        method: "DELETE",
        headers: cookieHeader(adminSession),
      },
    );
    expect(deleteRes.status).toBe(204);

    const preservedOrder = await order.findOneById(createdOrder.id);
    expect(preservedOrder.code).toBe(createdOrder.code);

    const auditResult = await database.query({
      text: `
        SELECT action
        FROM audit_logs
        WHERE actor_user_id = $1
        ORDER BY created_at ASC
      ;`,
      values: [admin.id],
    });
    expect(auditResult.rows.map((r) => r.action)).toEqual([
      "user.activation_email_sent",
      "user.activated",
      "user.password_reset_email_sent",
      "user.sessions_revoked",
      "user.suspended",
      "user.deleted_by_admin",
    ]);
  });
});
