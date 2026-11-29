import Page from "@/app/(protected)/trips/page";
import { renderWithProviders } from "@/jest.setup";
import { caller } from "@/trpc/server";
import { screen, within } from "@testing-library/react";

jest.mock("@/trpc/server", () => ({
  caller: {
    trips: {
      list: jest.fn(),
    },
  },
}));

jest.mock("@/components/pages/trips/no-trips/no-trips", () => {
  return function MockNoTrips() {
    return <div>No trips empty state</div>;
  };
});

jest.mock("@/components/pages/trips/trips-controls/trips-controls", () => {
  return function MockTripsControls() {
    return <div>Trip controls</div>;
  };
});

jest.mock("@/components/pages/trips/trip-card/trip-card", () => {
  return function MockTripCard({
    trip,
  }: {
    trip: { id: number; name: string };
  }) {
    return <article aria-label={`Trip ${trip.name}`}>{trip.name}</article>;
  };
});

const listTripsMock = jest.mocked(caller.trips.list);

describe("Trips page", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it("renders the empty state and does not render trip controls when there are no trips", async () => {
    listTripsMock.mockResolvedValue([]);

    renderWithProviders(await Page());

    expect(listTripsMock).toHaveBeenCalledTimes(1);
    expect(screen.getByText("No trips empty state")).toBeInTheDocument();
    expect(screen.queryByText("Trip controls")).not.toBeInTheDocument();
  });

  it("renders trip controls and a card for each trip", async () => {
    listTripsMock.mockResolvedValue([
      {
        id: 1,
        ownerId: "user-1",
        name: "Kocs",
        startDate: new Date("2026-05-10"),
        endDate: new Date("2026-05-15"),
        createdAt: new Date("2026-01-01"),
        updatedAt: new Date("2026-01-01"),
      },
      {
        id: 2,
        ownerId: "user-1",
        name: "Palatka",
        startDate: new Date("2026-07-10"),
        endDate: new Date("2026-07-20"),
        createdAt: new Date("2026-01-02"),
        updatedAt: new Date("2026-01-02"),
      },
    ]);

    renderWithProviders(await Page());

    expect(listTripsMock).toHaveBeenCalledTimes(1);
    expect(screen.getByText("Trip controls")).toBeInTheDocument();

    const lisbonCard = screen.getByRole("article", {
      name: "Trip Kocs",
    });
    const tokyoCard = screen.getByRole("article", {
      name: "Trip Palatka",
    });

    expect(within(lisbonCard).getByText("Kocs")).toBeInTheDocument();
    expect(within(tokyoCard).getByText("Palatka")).toBeInTheDocument();
  });
});
