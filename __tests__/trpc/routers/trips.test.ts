import { getTranslations } from "next-intl/server";
import { trip } from "@/db/schema";
import type { DefaultErrorShape } from "@trpc/server/unstable-core-do-not-import";
import { createCallerFactory } from "@/trpc/init";
import { appRouter } from "@/trpc/routers/_app";
import { getErrorMessage } from "@/trpc/util";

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

const getTranslatedError = async (error: Error, path: string) =>
  getErrorMessage(
    {
      message: error.message,
      code: -32600,
      data: { code: "BAD_REQUEST", httpStatus: 400, path },
    } satisfies DefaultErrorShape,
    await getTranslations("Backend"),
  );

describe("trips.create validation", () => {
  it.each([
    [
      "trip name",
      { name: " ", from: "2026-07-10", to: "2026-07-15" },
      "Name is required.",
    ],
    [
      "start date",
      { name: "Trip", from: "invalid", to: "2026-07-15" },
      "Enter a valid start date.",
    ],
    [
      "date range",
      { name: "Trip", from: "2026-07-15", to: "2026-07-10" },
      "The end date cannot be before the start date.",
    ],
  ])("returns a translated validation error for %s", async (_, input, expected) => {
    const caller = await createCaller();
    const error = await caller.trips.create(input).catch((caught: unknown) => caught);

    if (!(error instanceof Error)) {
      throw new Error("Expected a trip validation error");
    }

    expect(await getTranslatedError(error, "trips.create")).toBe(expected);
  });
});

describe("trips.get validation", () => {
  it("returns a translated error for an invalid trip identifier", async () => {
    const caller = await createCaller();
    const error = await caller.trips
      .get({ id: 0 })
      .catch((caught: unknown) => caught);

    if (!(error instanceof Error)) {
      throw new Error("Expected a trip identifier validation error");
    }

    expect(await getTranslatedError(error, "trips.get")).toBe(
      "The trip identifier is invalid.",
    );
  });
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
