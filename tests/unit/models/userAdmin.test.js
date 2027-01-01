import userAdmin, {
  deriveUserRole,
  deriveUserStatus,
  featuresForRole,
  resolveAdminUserUpdate,
} from "models/userAdmin.js";
import { ValidationError } from "infra/errors.js";

describe("models/userAdmin.js", () => {
  test("deriva corretamente status e papel a partir das features", () => {
    expect(deriveUserStatus(["read:activation_token"])).toBe("pending");
    expect(deriveUserStatus(userAdmin.ROLE_FEATURES.customer)).toBe("active");
    expect(deriveUserStatus([])).toBe("suspended");

    expect(deriveUserRole(userAdmin.ROLE_FEATURES.customer)).toBe("customer");
    expect(deriveUserRole(userAdmin.ROLE_FEATURES.orders_reader)).toBe(
      "orders_reader",
    );
    expect(deriveUserRole(userAdmin.ROLE_FEATURES.admin)).toBe("admin");
  });

  test("ativa conta pendente, promove papel, suspende e reativa para cliente", () => {
    const actor = { id: "admin-1" };
    const pendingUser = {
      id: "user-2",
      username: "cliente1",
      email: "cliente1@example.com",
      features: ["read:activation_token"],
    };

    const activated = resolveAdminUserUpdate({
      actorUser: actor,
      targetUser: pendingUser,
      input: { status: "active" },
    });
    expect(activated.status).toBe("active");
    expect(activated.role).toBe("customer");
    expect(activated.features).toEqual(featuresForRole("customer"));
    expect(activated.shouldExpireSessions).toBe(false);

    const promoted = resolveAdminUserUpdate({
      actorUser: actor,
      targetUser: { ...pendingUser, features: activated.features },
      input: { role: "admin" },
    });
    expect(promoted.role).toBe("admin");
    expect(promoted.features).toEqual(featuresForRole("admin"));
    expect(promoted.changedFields).toEqual(["role"]);

    const suspended = resolveAdminUserUpdate({
      actorUser: actor,
      targetUser: { ...pendingUser, features: promoted.features },
      input: { status: "suspended" },
    });
    expect(suspended.status).toBe("suspended");
    expect(suspended.features).toEqual([]);
    expect(suspended.shouldExpireSessions).toBe(true);

    const reactivated = resolveAdminUserUpdate({
      actorUser: actor,
      targetUser: { ...pendingUser, features: [] },
      input: { status: "active" },
    });
    expect(reactivated.status).toBe("active");
    expect(reactivated.role).toBe("customer");
    expect(reactivated.features).toEqual(featuresForRole("customer"));
  });

  test("bloqueia auto-suspensão, auto-rebaixamento e campos inválidos", () => {
    const admin = {
      id: "admin-1",
      username: "admin",
      email: "admin@example.com",
      features: featuresForRole("admin"),
    };

    expect(() =>
      resolveAdminUserUpdate({
        actorUser: admin,
        targetUser: admin,
        input: { status: "suspended" },
      }),
    ).toThrow(ValidationError);

    expect(() =>
      resolveAdminUserUpdate({
        actorUser: admin,
        targetUser: admin,
        input: { role: "customer" },
      }),
    ).toThrow(ValidationError);

    expect(() =>
      resolveAdminUserUpdate({
        actorUser: admin,
        targetUser: {
          id: "user-2",
          username: "pendente",
          email: "p@example.com",
          features: ["read:activation_token"],
        },
        input: { role: "admin" },
      }),
    ).toThrow(ValidationError);

    expect(() =>
      resolveAdminUserUpdate({
        actorUser: admin,
        targetUser: admin,
        input: { password: "123" },
      }),
    ).toThrow(ValidationError);

    expect(() =>
      resolveAdminUserUpdate({
        actorUser: admin,
        targetUser: admin,
        input: { features: [] },
      }),
    ).toThrow(ValidationError);
  });
});
