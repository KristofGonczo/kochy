import { getTranslations } from "next-intl/server";
import { trip } from "@/db/schema";
import { createCallerFactory } from "@/trpc/init";
import { appRouter } from "@/trpc/routers/_app";

const mockReturning = jest.fn();
const mockWhere = jest.fn(() => ({ returning: mockReturning }));
const mockSet = jest.fn(() => ({ where: mockWhere }));
const mockUpdate = jest.fn(() => ({ set: mockSet }));
const mockTransaction = { update: mockUpdate };

jest.mock("@/lib/auth", () => ({
  auth: { api: { getSession: jest.fn() } },
}));

jest.mock("@/db/rls", () => ({
  withUserRLS: jest.fn(
    (_userId: string, callback: (tx: typeof mockTransaction) => unknown) =>
      callback(mockTransaction),
  ),
}));

const createCaller = async () =>
  createCallerFactory(appRouter)({
    user: {
      id: "user-1",
      name: "Test User",
      email: "test@example.com",
      emailVerified: true,
      image: null,
      createdAt: new Date("2026-01-01T00:00:00Z"),
      updatedAt: new Date("2026-01-01T00:00:00Z"),
    },
    t: await getTranslations("Backend"),
  });

describe("trips.update", () => {
  const input = {
    id: 7,
    name: "Updated trip",
    from: "2026-07-10",
    to: "2026-07-15",
  };

  beforeEach(() => {
    jest.clearAllMocks();
  });

  it("maps a date consistency database error to BAD_REQUEST", async () => {
    const databaseError = Object.assign(new Error("Date outside trip"), {
      code: "23514",
    });
    mockReturning.mockRejectedValue(databaseError);
    const caller = await createCaller();

    await expect(caller.trips.update(input)).rejects.toMatchObject({
      code: "BAD_REQUEST",
      message: "Trips.dateRangeConflictsWithItems",
      cause: databaseError,
    });
    expect(mockUpdate).toHaveBeenCalledWith(trip);
  });

  it("propagates unrelated database errors", async () => {
    const databaseError = Object.assign(new Error("Unexpected database error"), {
      code: "08006",
    });
    mockReturning.mockRejectedValue(databaseError);
    const caller = await createCaller();

    await expect(caller.trips.update(input)).rejects.toMatchObject({
      code: "INTERNAL_SERVER_ERROR",
      cause: databaseError,
    });
  });
});
