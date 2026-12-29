import { getTranslations } from "next-intl/server";
import { eq } from "drizzle-orm";
import { InferSelectModel } from "drizzle-orm/table";
import { DatabaseError } from "pg";
import type { DefaultErrorShape } from "@trpc/server/unstable-core-do-not-import";
import { tripDetail } from "@/db/schema";
import { createCallerFactory } from "@/trpc/init";
import { appRouter } from "@/trpc/routers/_app";
import { getErrorMessage } from "@/trpc/util";

const mockDetailsWhere = jest.fn();
const mockFrom = jest.fn(() => ({ where: mockDetailsWhere }));
const mockSelect = jest.fn(() => ({ from: mockFrom }));
const mockReturning = jest.fn();
const mockValues = jest.fn(() => ({ returning: mockReturning }));
const mockInsert = jest.fn(() => ({ values: mockValues }));
const mockUpdateReturning = jest.fn();
const mockUpdateWhere = jest.fn(() => ({ returning: mockUpdateReturning }));
const mockUpdateSet = jest.fn(() => ({ where: mockUpdateWhere }));
const mockUpdate = jest.fn(() => ({ set: mockUpdateSet }));
const mockDeleteWhere = jest.fn();
const mockDelete = jest.fn(() => ({ where: mockDeleteWhere }));
const mockTransaction = {
  select: mockSelect,
  insert: mockInsert,
  update: mockUpdate,
  delete: mockDelete,
};

jest.mock("@/lib/auth", () => ({
  auth: { api: { getSession: jest.fn() } },
}));

jest.mock("@/db/rls", () => ({
  withUserRLS: jest.fn(
    (_userId: string, callback: (tx: typeof mockTransaction) => unknown) =>
      callback(mockTransaction),
  ),
}));

type TripDetail = InferSelectModel<typeof tripDetail>;

const createDatabaseError = (message: string, code: string) =>
  Object.assign(new DatabaseError(message, 0, "error"), { code });

const details: TripDetail[] = [
  {
    id: 1,
    tripId: 7,
    startTime: "2026-07-12 10:00:00",
    endTime: null,
    type: "NOTE",
    title: "First note",
    data: { text: "First note" },
    createdAt: new Date("2026-01-01T00:00:00Z"),
    updatedAt: new Date("2026-01-01T00:00:00Z"),
  },
  {
    id: 2,
    tripId: 7,
    startTime: null,
    endTime: "2026-07-12 12:00:00",
    type: "NOTE",
    title: "Second note",
    data: { text: "Second note" },
    createdAt: new Date("2026-01-02T00:00:00Z"),
    updatedAt: new Date("2026-01-02T00:00:00Z"),
  },
  {
    id: 3,
    tripId: 7,
    startTime: null,
    endTime: null,
    type: "NOTE",
    title: "Trip-wide note",
    data: { text: "Trip-wide note" },
    createdAt: new Date("2026-01-03T00:00:00Z"),
    updatedAt: new Date("2026-01-03T00:00:00Z"),
  },
];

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

describe("tripDetails.list", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockDetailsWhere.mockResolvedValue(details);
  });

  it("groups records by start or end date and keeps unscheduled records separate", async () => {
    const caller = await createCaller();

    const result = await caller.tripDetails.list({ tripId: 7 });

    expect(mockDetailsWhere).toHaveBeenCalledWith(eq(tripDetail.tripId, 7));
    expect(result).toEqual({
      byDate: { "2026-07-12": [details[0], details[1]] },
      undated: [details[2]],
    });
  });
});

describe("tripDetails.create", () => {
  const createdDetail: TripDetail = {
    id: 4,
    tripId: 7,
    startTime: "2026-07-10 09:00:00",
    endTime: "2026-07-10 10:00:00",
    type: "NOTE",
    title: "Dinner",
    data: { text: "Created note" },
    createdAt: new Date("2026-01-04T00:00:00Z"),
    updatedAt: new Date("2026-01-04T00:00:00Z"),
  };

  beforeEach(() => {
    jest.clearAllMocks();
    mockReturning.mockResolvedValue([createdDetail]);
  });

  it("creates and returns a detail with start and end times", async () => {
    const caller = await createCaller();
    const input = {
      tripId: 7,
      title: "  Dinner  ",
      startTime: "2026-07-10T09:00",
      endTime: "2026-07-10T10:00",
      type: "NOTE" as const,
      data: { text: "Created note" },
    };

    await expect(caller.tripDetails.create(input)).resolves.toEqual(
      createdDetail,
    );
    expect(mockSelect).not.toHaveBeenCalled();
    expect(mockInsert).toHaveBeenCalledWith(tripDetail);
    expect(mockValues).toHaveBeenCalledWith({ ...input, title: "Dinner" });
  });

  it("allows trip-wide details with null or omitted times", async () => {
    const caller = await createCaller();
    const baseInput = {
      tripId: 7,
      title: "Trip-wide note",
      type: "NOTE" as const,
      data: { text: "Trip-wide note" },
    };

    await expect(
      caller.tripDetails.create({
        ...baseInput,
        startTime: null,
        endTime: null,
      }),
    ).resolves.toEqual(createdDetail);
    await expect(caller.tripDetails.create(baseInput)).resolves.toEqual(
      createdDetail,
    );
  });

  it("strips NOTE data properties other than text before persistence", async () => {
    const caller = await createCaller();
    const input = {
      tripId: 7,
      title: "Created note",
      type: "NOTE" as const,
      data: { text: "Created note", extra: "not persisted" },
    };

    await expect(caller.tripDetails.create(input)).resolves.toEqual(
      createdDetail,
    );
    expect(mockValues).toHaveBeenCalledWith({
      ...input,
      data: { text: "Created note" },
    });
  });

  it.each([
    ["string data", '{"text":"Created note"}'],
    ["missing text", {}],
    ["non-string text", { text: 42 }],
  ])("rejects NOTE data with %s", async (_description, data) => {
    const caller = await createCaller();

    await expect(
      caller.tripDetails.create({
        tripId: 7,
        title: "Note",
        type: "NOTE",
        data,
      }),
    ).rejects.toMatchObject({ code: "BAD_REQUEST" });
    expect(mockInsert).not.toHaveBeenCalled();
  });

  it("rejects an end time before the start time", async () => {
    const caller = await createCaller();

    await expect(
      caller.tripDetails.create({
        tripId: 7,
        title: "Invalid time range",
        startTime: "2026-07-10T10:00",
        endTime: "2026-07-10T09:00",
        type: "NOTE",
        data: { text: "Invalid time range" },
      }),
    ).rejects.toMatchObject({ code: "BAD_REQUEST" });
    expect(mockInsert).not.toHaveBeenCalled();
  });

  it.each(["", "   "])("rejects an empty title %j", async (title) => {
    const caller = await createCaller();

    await expect(
      caller.tripDetails.create({
        tripId: 7,
        title,
        type: "NOTE",
        data: { text: "Created note" },
      }),
    ).rejects.toMatchObject({ code: "BAD_REQUEST" });
    expect(mockInsert).not.toHaveBeenCalled();
  });

  it("translates title validation errors returned by the backend", async () => {
    const caller = await createCaller();
    const error = await caller.tripDetails
      .create({
        tripId: 7,
        title: " ",
        type: "NOTE",
        data: { text: "Valid note text" },
      })
      .catch((caught: unknown) => caught);

    if (!(error instanceof Error)) {
      throw new Error("Expected a title validation error");
    }

    const errorShape = {
      message: error.message,
      code: -32600,
      data: {
        code: "BAD_REQUEST",
        httpStatus: 400,
        path: "tripDetails.create",
      },
    } satisfies DefaultErrorShape;

    const t = await getTranslations("Backend");
    expect(JSON.parse(error.message)[0].message).toBe(
      "TripDetails.titleRequired",
    );
    expect(getErrorMessage(errorShape, t)).toBe(
      "Enter a title for this itinerary item.",
    );
    expect(mockInsert).not.toHaveBeenCalled();
  });

  it("translates blank note text validation errors returned by the backend", async () => {
    const caller = await createCaller();
    const error = await caller.tripDetails
      .create({
        tripId: 7,
        title: "Dinner",
        type: "NOTE",
        data: { text: "   " },
      })
      .catch((caught: unknown) => caught);

    if (!(error instanceof Error)) {
      throw new Error("Expected a note text validation error");
    }

    expect(JSON.parse(error.message)[0].message).toBe(
      "TripDetails.textRequired",
    );

    const errorShape = {
      message: error.message,
      code: -32600,
      data: {
        code: "BAD_REQUEST",
        httpStatus: 400,
        path: "tripDetails.create",
      },
    } satisfies DefaultErrorShape;

    expect(getErrorMessage(errorShape, await getTranslations("Backend"))).toBe(
      "Enter text for this note.",
    );
    expect(mockInsert).not.toHaveBeenCalled();
  });

  it("maps an out-of-range database error to BAD_REQUEST and preserves its cause", async () => {
    const databaseError = createDatabaseError("Date outside trip", "23514");
    mockReturning.mockRejectedValue(databaseError);
    const caller = await createCaller();

    await expect(
      caller.tripDetails.create({
        tripId: 7,
        title: "Out of range",
        startTime: "2026-07-16T09:00",
        type: "NOTE",
        data: { text: "Out of range" },
      }),
    ).rejects.toMatchObject({
      code: "BAD_REQUEST",
      message: "TripDetails.dateOutOfRange",
      cause: databaseError,
    });
    expect(mockInsert).toHaveBeenCalledWith(tripDetail);
  });

  it("maps a missing-trip database error to NOT_FOUND and preserves its cause", async () => {
    const databaseError = createDatabaseError("Trip not found", "23503");
    mockReturning.mockRejectedValue(databaseError);
    const caller = await createCaller();

    await expect(
      caller.tripDetails.create({
        tripId: 999,
        title: "Unknown trip",
        type: "NOTE",
        data: { text: "Unknown trip" },
      }),
    ).rejects.toMatchObject({
      code: "NOT_FOUND",
      message: "TripDetails.tripNotFound",
      cause: databaseError,
    });
    expect(mockInsert).toHaveBeenCalledWith(tripDetail);
  });

  it("propagates unrelated database errors", async () => {
    const databaseError = createDatabaseError("Unexpected database error", "08006");
    mockReturning.mockRejectedValue(databaseError);
    const caller = await createCaller();

    await expect(
      caller.tripDetails.create({
        tripId: 7,
        title: "Database failure",
        type: "NOTE",
        data: { text: "Database failure" },
      }),
    ).rejects.toMatchObject({
      code: "INTERNAL_SERVER_ERROR",
      cause: databaseError,
    });
  });
});

describe("tripDetails.update", () => {
  const updatedDetail: TripDetail = {
    id: 4,
    tripId: 7,
    startTime: "2026-07-10 09:00:00",
    endTime: "2026-07-10 10:00:00",
    type: "NOTE",
    title: "Dinner",
    data: { text: "Updated note" },
    createdAt: new Date("2026-01-04T00:00:00Z"),
    updatedAt: new Date("2026-01-05T00:00:00Z"),
  };

  beforeEach(() => {
    jest.clearAllMocks();
    mockUpdateReturning.mockResolvedValue([updatedDetail]);
  });

  it("updates and returns a detail using the create fields", async () => {
    const caller = await createCaller();
    const input = {
      id: 4,
      tripId: 7,
      title: "Dinner",
      startTime: "2026-07-10T09:00",
      endTime: "2026-07-10T10:00",
      type: "NOTE" as const,
      data: { text: "Updated note", extra: "not persisted" },
    };

    await expect(caller.tripDetails.update(input)).resolves.toEqual(
      updatedDetail,
    );
    expect(mockUpdate).toHaveBeenCalledWith(tripDetail);
    expect(mockUpdateSet).toHaveBeenCalledWith({
      tripId: input.tripId,
      title: input.title,
      startTime: input.startTime,
      endTime: input.endTime,
      type: input.type,
      data: { text: "Updated note" },
    });
    expect(mockUpdateWhere).toHaveBeenCalledWith(eq(tripDetail.id, input.id));
  });

  it("rejects NOTE data with a string payload", async () => {
    const caller = await createCaller();

    await expect(
      caller.tripDetails.update({
        id: 4,
        tripId: 7,
        title: "Updated note",
        type: "NOTE",
        data: '{"text":"Updated note"}',
      }),
    ).rejects.toMatchObject({ code: "BAD_REQUEST" });
    expect(mockUpdate).not.toHaveBeenCalled();
  });

  it("returns NOT_FOUND when the detail does not exist", async () => {
    mockUpdateReturning.mockResolvedValue([]);
    const caller = await createCaller();

    await expect(
      caller.tripDetails.update({
        id: 999,
        tripId: 7,
        title: "Unknown detail",
        type: "NOTE",
        data: { text: "Unknown detail" },
      }),
    ).rejects.toMatchObject({ code: "NOT_FOUND" });
  });

  it("maps an out-of-range database error to BAD_REQUEST and preserves its cause", async () => {
    const databaseError = createDatabaseError("Date outside trip", "23514");
    mockUpdateReturning.mockRejectedValue(databaseError);
    const caller = await createCaller();

    await expect(
      caller.tripDetails.update({
        id: 4,
        tripId: 7,
        title: "Out of range",
        startTime: "2026-07-16T09:00",
        type: "NOTE",
        data: { text: "Out of range" },
      }),
    ).rejects.toMatchObject({
      code: "BAD_REQUEST",
      message: "TripDetails.dateOutOfRange",
      cause: databaseError,
    });
  });

  it("maps a missing-trip database error to NOT_FOUND and preserves its cause", async () => {
    const databaseError = createDatabaseError("Trip not found", "23503");
    mockUpdateReturning.mockRejectedValue(databaseError);
    const caller = await createCaller();

    await expect(
      caller.tripDetails.update({
        id: 4,
        tripId: 999,
        title: "Unknown trip",
        type: "NOTE",
        data: { text: "Unknown trip" },
      }),
    ).rejects.toMatchObject({
      code: "NOT_FOUND",
      message: "TripDetails.tripNotFound",
      cause: databaseError,
    });
  });
});

describe("tripDetails.delete", () => {
  const deleteResult = [{ id: 1 }];

  beforeEach(() => {
    jest.clearAllMocks();
    mockDeleteWhere.mockResolvedValue(deleteResult);
  });

  it("deletes by ID and returns the database result", async () => {
    const caller = await createCaller();

    await expect(caller.tripDetails.delete({ id: 1 })).resolves.toEqual(
      deleteResult,
    );
    expect(mockDelete).toHaveBeenCalledWith(tripDetail);
    expect(mockDeleteWhere).toHaveBeenCalledWith(eq(tripDetail.id, 1));
  });
});
