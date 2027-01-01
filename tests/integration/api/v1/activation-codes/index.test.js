import orchestrator from "tests/orchestrator.js";
import database from "infra/database.js";
import webserver from "infra/webserver.js";

beforeAll(async () => {
  await orchestrator.waitForAllServices();
  await orchestrator.clearDatabase();
  await orchestrator.runPendingMigrations();
});

async function createUserWithFeatures(features = []) {
  const createdUser = await orchestrator.createUser();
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

describe("API /api/v1/activation-codes (acessos do aplicativo)", () => {
  test("Bloqueia anônimos e contas sem manage:access:all", async () => {
    const { sessionObject: ordersAdmin } = await createUserWithFeatures([
      "read:order:all",
      "update:order:all",
    ]);

    const anonGet = await fetch(`${webserver.origin}/api/v1/activation-codes`);
    expect(anonGet.status).toBe(403);

    const ordersPost = await fetch(
      `${webserver.origin}/api/v1/activation-codes`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...cookieHeader(ordersAdmin),
        },
        body: JSON.stringify({ boards: ["vermelho"] }),
      },
    );
    expect(ordersPost.status).toBe(403);
  });

  test("Ciclo completo: gera código avulso, aparece em Meus códigos, libera aparelho e revoga/reativa", async () => {
    const { user: admin, sessionObject: adminSession } =
      await createUserWithFeatures(["manage:access:all"]);
    const { user: customer, sessionObject: customerSession } =
      await createUserWithFeatures([]);

    // 1. Admin cria código avulso vinculado ao e-mail do cliente.
    const createResponse = await fetch(
      `${webserver.origin}/api/v1/activation-codes`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...cookieHeader(adminSession),
        },
        body: JSON.stringify({
          boards: ["vermelho", "azul"],
          customer_email: customer.email,
          note: "Cortesia de lançamento",
        }),
      },
    );
    expect(createResponse.status).toBe(201);
    const created = await createResponse.json();
    expect(created).toMatchObject({
      is_manual: true,
      boards: ["vermelho", "azul"],
      customer_email: customer.email,
      note: "Cortesia de lançamento",
      devices_count: 0,
      devices: [],
    });

    // 2. O código avulso aparece em GET /api/v1/user/activations da conta do cliente.
    const myCodesResponse = await fetch(
      `${webserver.origin}/api/v1/user/activations`,
      { headers: cookieHeader(customerSession) },
    );
    expect(myCodesResponse.status).toBe(200);
    const myCodes = await myCodesResponse.json();
    expect(myCodes).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          code: created.code,
          boards: ["vermelho", "azul"],
          order_code: null,
        }),
      ]),
    );
    expect(myCodes[0]).not.toHaveProperty("note");

    // 3. Cliente ativa 2 aparelhos; o 3º é barrado.
    for (const deviceId of ["phone-1", "phone-2"]) {
      const actRes = await fetch(`${webserver.origin}/api/v1/app/activate`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...cookieHeader(customerSession),
        },
        body: JSON.stringify({ code: created.code, device_id: deviceId }),
      });
      expect(actRes.status).toBe(200);
    }

    const thirdBlocked = await fetch(
      `${webserver.origin}/api/v1/app/activate`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code: created.code, device_id: "phone-3" }),
      },
    );
    expect(thirdBlocked.status).toBe(403);

    // 4. Admin lista e remove o primeiro aparelho para liberar uma vaga.
    const listResponse = await fetch(
      `${webserver.origin}/api/v1/activation-codes`,
      { headers: cookieHeader(adminSession) },
    );
    expect(listResponse.status).toBe(200);
    const list = await listResponse.json();
    const listed = list.find((item) => item.id === created.id);
    expect(listed.devices).toHaveLength(2);
    const firstDeviceRecordId = listed.devices[0].id;

    const removeResponse = await fetch(
      `${webserver.origin}/api/v1/activation-codes/${created.id}/devices/${firstDeviceRecordId}`,
      {
        method: "DELETE",
        headers: cookieHeader(adminSession),
      },
    );
    expect(removeResponse.status).toBe(200);
    const afterRemove = await removeResponse.json();
    expect(afterRemove.devices_count).toBe(1);

    // 5. Agora o 3º aparelho consegue ativar.
    const thirdAllowed = await fetch(
      `${webserver.origin}/api/v1/app/activate`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code: created.code, device_id: "phone-3" }),
      },
    );
    expect(thirdAllowed.status).toBe(200);

    // 6. Admin revoga o código: bloqueia check-access, ativações e oculta de Meus códigos.
    const revokeResponse = await fetch(
      `${webserver.origin}/api/v1/activation-codes/${created.id}`,
      {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          ...cookieHeader(adminSession),
        },
        body: JSON.stringify({ revoked: true }),
      },
    );
    expect(revokeResponse.status).toBe(200);
    expect((await revokeResponse.json()).revoked_at).toBeTruthy();

    const checkRevoked = await fetch(
      `${webserver.origin}/api/v1/app/check-access?device_id=phone-3`,
    );
    expect((await checkRevoked.json()).boards).toEqual([]);

    const myCodesRevoked = await fetch(
      `${webserver.origin}/api/v1/user/activations`,
      { headers: cookieHeader(customerSession) },
    );
    expect(await myCodesRevoked.json()).toEqual([]);

    // 7. Reativar devolve acesso online no servidor.
    const restoreResponse = await fetch(
      `${webserver.origin}/api/v1/activation-codes/${created.id}`,
      {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          ...cookieHeader(adminSession),
        },
        body: JSON.stringify({ revoked: false }),
      },
    );
    expect(restoreResponse.status).toBe(200);

    const checkRestored = await fetch(
      `${webserver.origin}/api/v1/app/check-access?device_id=phone-3`,
    );
    expect((await checkRestored.json()).boards).toEqual(["azul", "vermelho"]);

    // Confere auditoria registrada para o admin.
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
      "activation_code.created",
      "activation_code.device_removed",
      "activation_code.revoked",
      "activation_code.restored",
    ]);
  });
});
