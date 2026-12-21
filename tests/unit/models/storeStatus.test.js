import database from "infra/database.js";
import { ValidationError } from "infra/errors.js";
import storeStatus from "models/storeStatus.js";

jest.mock("infra/database.js", () => ({
  __esModule: true,
  default: {
    query: jest.fn(),
  },
}));

describe("models/storeStatus.js", () => {
  beforeEach(() => {
    database.query.mockReset();
  });

  test(".get() e .isPaused() leem o registro default e normalizam ausência de linha", async () => {
    database.query.mockResolvedValueOnce({ rows: [] });

    await expect(storeStatus.get()).resolves.toEqual({
      sales_paused: false,
      updated_at: null,
    });
    expect(database.query).toHaveBeenCalledWith(
      expect.objectContaining({
        values: ["default"],
      }),
    );

    database.query.mockResolvedValueOnce({
      rows: [{ sales_paused: true, updated_at: "2026-12-21T12:00:00.000Z" }],
    });

    await expect(storeStatus.isPaused()).resolves.toBe(true);
  });

  test(".setPaused() exige booleano e grava no banco com actorUserId", async () => {
    await expect(storeStatus.setPaused("true", "admin-1")).rejects.toThrow(
      ValidationError,
    );
    await expect(storeStatus.setPaused(null, "admin-1")).rejects.toThrow(
      ValidationError,
    );
    await expect(storeStatus.setPaused(undefined, "admin-1")).rejects.toThrow(
      ValidationError,
    );
    expect(database.query).not.toHaveBeenCalled();

    const updatedAt = "2026-12-21T15:00:00.000Z";
    database.query.mockResolvedValueOnce({
      rows: [{ sales_paused: true, updated_at: updatedAt }],
    });

    await expect(storeStatus.setPaused(true, "admin-1")).resolves.toEqual({
      sales_paused: true,
      updated_at: updatedAt,
    });
    expect(database.query).toHaveBeenCalledWith(
      expect.objectContaining({
        values: ["default", true, "admin-1"],
      }),
    );
  });
});
