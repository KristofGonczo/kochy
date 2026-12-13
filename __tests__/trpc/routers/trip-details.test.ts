import { getTranslations } from "next-intl/server";
import { eq } from "drizzle-orm";
import { InferSelectModel } from "drizzle-orm/table";
import { tripDetail } from "@/db/schema";
import { createCallerFactory } from "@/trpc/init";
import { appRouter } from "@/trpc/routers/_app";

const mockWhere = jest.fn();
const mockFrom = jest.fn(() => ({ where: mockWhere }));
const mockSelect = jest.fn(() => ({ from: mockFrom }));
const mockTransaction = { select: mockSelect };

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

const details: TripDetail[] = [
  {
    id: 1,
    tripId: 7,
    date: "2026-07-12",
    type: "NOTE",
    data: { text: "First note" },
    createdAt: new Date("2026-01-01T00:00:00Z"),
    updatedAt: new Date("2026-01-01T00:00:00Z"),
  },
  {
    id: 2,
    tripId: 7,
    date: "2026-07-12",
    type: "NOTE",
    data: { text: "Second note" },
    createdAt: new Date("2026-01-02T00:00:00Z"),
    updatedAt: new Date("2026-01-02T00:00:00Z"),
  },
  {
    id: 3,
    tripId: 7,
    date: null,
    type: "NOTE",
    data: { text: "Trip-wide note" },
    createdAt: new Date("2026-01-03T00:00:00Z"),
    updatedAt: new Date("2026-01-03T00:00:00Z"),
  },
];

describe("tripDetails.list", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockWhere.mockResolvedValue(details);
  });

  it("filters by trip and groups records by date with undated records separately", async () => {
    const caller = createCallerFactory(appRouter)({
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

    const result = await caller.tripDetails.list({ tripId: 7 });

    expect(mockWhere).toHaveBeenCalledWith(eq(tripDetail.tripId, 7));
    expect(result).toEqual({
      byDate: { "2026-07-12": [details[0], details[1]] },
      undated: [details[2]],
    });
  });
});
