import Page from "@/app/(protected)/trips/[tripId]/page";
import { renderWithProviders } from "@/jest.setup";
import { caller } from "@/trpc/server";
import { TRPCError } from "@trpc/server";
import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { InferSelectModel } from "drizzle-orm/table";
import { tripDetail } from "@/db/schema";
import { notFound } from "next/navigation";

jest.mock("@/trpc/server", () => ({
  caller: {
    trips: {
      get: jest.fn(),
    },
    tripDetails: {
      list: jest.fn(),
    },
  },
}));

jest.mock(
  "@/components/pages/trips/new-trip-details-dialog/new-trip-details-dialog",
  () => ({
    __esModule: true,
    default: ({
      triggerLabel,
      defaultDate,
    }: {
      triggerLabel?: string;
      defaultDate: string | null;
    }) => (
      <button
        data-trigger-label={triggerLabel ? "labeled" : "icon"}
        data-date={defaultDate ?? "general"}
        aria-label="Add itinerary item"
      >
        {triggerLabel ?? "+"}
      </button>
    ),
  }),
);

jest.mock(
  "@/components/pages/trips/delete-trip-detail-dialog/delete-trip-detail-dialog",
  () => ({
    __esModule: true,
    default: () => null,
  }),
);

jest.mock(
  "@/components/pages/trips/update-trip-details-dialog/update-trip-details-dialog",
  () => ({
    __esModule: true,
    default: () => null,
  }),
);

jest.mock("next/navigation", () => ({
  notFound: jest.fn(() => {
    throw new Error("NEXT_NOT_FOUND");
  }),
}));

const getTripMock = jest.mocked(caller.trips.get);
const listTripDetailsMock = jest.mocked(caller.tripDetails.list);
const notFoundMock = jest.mocked(notFound);

const createTripDetail = (
  id: number,
  startTime: string | null,
  endTime: string | null,
  text: string,
): InferSelectModel<typeof tripDetail> => ({
  id,
  tripId: 42,
  startTime,
  endTime,
  type: "NOTE",
  title: `Detail ${id}`,
  data: { text },
  createdAt: new Date("2026-01-01"),
  updatedAt: new Date("2026-01-01"),
});

describe("Trip details page", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    listTripDetailsMock.mockResolvedValue({ byDate: {}, undated: [] });
  });

  it("loads the trip details and renders general and date-specific details", async () => {
    const user = userEvent.setup();
    getTripMock.mockResolvedValue({
      id: 42,
      ownerId: "user-1",
      name: "Lisbon",
      startDate: "2026-05-10",
      endDate: "2026-05-15",
      createdAt: new Date("2026-01-01"),
      updatedAt: new Date("2026-01-01"),
    });
    listTripDetailsMock.mockResolvedValue({
      byDate: {
        "2026-05-12": [
          createTripDetail(
            1,
            "2026-05-12 09:00:00",
            "2026-05-12 10:00:00",
            "Tuesday detail",
          ),
        ],
      },
      undated: [createTripDetail(2, null, null, "Trip-wide detail")],
    });

    const { container } = renderWithProviders(
      await Page({ params: Promise.resolve({ tripId: "42" }) }),
    );

    expect(getTripMock).toHaveBeenCalledWith({ id: 42 });
    expect(listTripDetailsMock).toHaveBeenCalledWith({ tripId: 42 });
    expect(
      screen.getByRole("heading", { name: "Lisbon", level: 1 }),
    ).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "General details" })).toBeInTheDocument();
    expect(screen.getByText("Trip-wide detail")).toBeInTheDocument();
    expect(screen.getByText("Detail 2")).toBeInTheDocument();
    expect(
      container.querySelector(
        'button[data-trigger-label="icon"][data-date="general"]',
      ),
    ).toBeInTheDocument();
    expect(
      container.querySelector(
        'button[data-trigger-label="icon"][data-date="2026-05-12"]',
      ),
    ).toBeInTheDocument();

    const tuesdayContent = screen
      .getByText("Tuesday detail")
      .closest('[data-slot="collapsible"]');
    expect(tuesdayContent).toHaveTextContent("Tuesday, May 12");
    expect(tuesdayContent).not.toHaveTextContent("Trip-wide detail");
    const tuesdayAddButton = tuesdayContent?.querySelector(
      'button[data-trigger-label="icon"]',
    );
    expect(tuesdayAddButton).toBeInTheDocument();
    expect(tuesdayAddButton?.nextElementSibling).toHaveAttribute("aria-label");
    const tuesdayCollapseTrigger = tuesdayAddButton?.nextElementSibling;
    expect(tuesdayCollapseTrigger).toHaveAttribute("aria-expanded", "true");
    expect(tuesdayCollapseTrigger).toHaveClass("aria-expanded:bg-transparent");
    await user.click(tuesdayCollapseTrigger!);
    expect(tuesdayCollapseTrigger).toHaveAttribute("aria-expanded", "false");
    await user.click(tuesdayCollapseTrigger!);
    expect(tuesdayCollapseTrigger).toHaveAttribute("aria-expanded", "true");

    expect(
      screen.getAllByRole("heading", { level: 2 }).map((heading) => heading.textContent),
    ).toEqual([
      "General details",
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

  it("renders one day and empty states for a same-day trip", async () => {
    getTripMock.mockResolvedValue({
      id: 42,
      ownerId: "user-1",
      name: "A single day",
      startDate: "2026-05-10",
      endDate: "2026-05-10",
      createdAt: new Date("2026-01-01"),
      updatedAt: new Date("2026-01-01"),
    });

    renderWithProviders(
      await Page({ params: Promise.resolve({ tripId: "42" }) }),
    );

    expect(
      screen.getByText("No general details have been added to this trip yet."),
    ).toBeInTheDocument();
    expect(
      screen.getByText("No itinerary items have been added for this day yet."),
    ).toBeInTheDocument();
    expect(
      screen.getAllByRole("heading", { level: 2 }).map((heading) => heading.textContent),
    ).toEqual(["General details", "Sunday, May 10"]);
  });

  it("rethrows an error when trip details cannot be loaded", async () => {
    getTripMock.mockResolvedValue({
      id: 42,
      ownerId: "user-1",
      name: "Lisbon",
      startDate: "2026-05-10",
      endDate: "2026-05-15",
      createdAt: new Date("2026-01-01"),
      updatedAt: new Date("2026-01-01"),
    });
    listTripDetailsMock.mockRejectedValue(new Error("Details unavailable"));

    await expect(
      Page({ params: Promise.resolve({ tripId: "42" }) }),
    ).rejects.toThrow("Details unavailable");
  });
});
