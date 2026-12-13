import Page from "@/app/(protected)/trips/[tripId]/page";
import { renderWithProviders } from "@/jest.setup";
import { caller } from "@/trpc/server";
import { TRPCError } from "@trpc/server";
import { screen } from "@testing-library/react";
import { notFound } from "next/navigation";

jest.mock("@/trpc/server", () => ({
  caller: {
    trips: {
      get: jest.fn(),
    },
  },
}));

jest.mock("next/navigation", () => ({
  notFound: jest.fn(() => {
    throw new Error("NEXT_NOT_FOUND");
  }),
}));

const getTripMock = jest.mocked(caller.trips.get);
const notFoundMock = jest.mocked(notFound);

describe("Trip details page", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it("loads the requested trip and renders its name and each trip day", async () => {
    getTripMock.mockResolvedValue({
      id: 42,
      ownerId: "user-1",
      name: "Lisbon",
      startDate: "2026-05-10",
      endDate: "2026-05-15",
      createdAt: new Date("2026-01-01"),
      updatedAt: new Date("2026-01-01"),
    });

    renderWithProviders(
      await Page({ params: Promise.resolve({ tripId: "42" }) }),
    );

    expect(getTripMock).toHaveBeenCalledWith({ id: 42 });
    expect(
      screen.getByRole("heading", { name: "Lisbon", level: 1 }),
    ).toBeInTheDocument();
    expect(
      screen.getAllByRole("heading", { level: 2 }).map((heading) => heading.textContent),
    ).toEqual([
      "Sunday, May 10",
      "Monday, May 11",
      "Tuesday, May 12",
      "Wednesday, May 13",
      "Thursday, May 14",
      "Friday, May 15",
    ]);
  });

  it("uses Next.js 404 handling when the trip query returns NOT_FOUND", async () => {
    getTripMock.mockRejectedValue(new TRPCError({ code: "NOT_FOUND" }));

    await expect(
      Page({ params: Promise.resolve({ tripId: "404" }) }),
    ).rejects.toThrow("NEXT_NOT_FOUND");

    expect(notFoundMock).toHaveBeenCalledTimes(1);
  });

  it("rethrows errors other than NOT_FOUND", async () => {
    getTripMock.mockRejectedValue(new Error("Database unavailable"));

    await expect(
      Page({ params: Promise.resolve({ tripId: "42" }) }),
    ).rejects.toThrow("Database unavailable");

    expect(notFoundMock).not.toHaveBeenCalled();
  });
});
