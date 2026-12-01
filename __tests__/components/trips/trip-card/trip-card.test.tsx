import TripCard from "@/components/pages/trips/trip-card/trip-card";
import { renderWithProviders } from "@/jest.setup";
import { screen } from "@testing-library/react";
import { getFormatter } from "next-intl/server";

jest.mock(
  "@/components/pages/trips/trip-card/trip-card-actions",
  () =>
    function MockTripCardActions({ trip }: { trip: { id: number } }) {
      return <div data-testid="trip-card-actions" data-trip-id={trip.id} />;
    },
);

jest.mock("next-intl/server", () => ({
  getFormatter: jest.fn(async () => ({
    dateTime: (date: Date) => `formatted-${date.toISOString().slice(0, 10)}`,
  })),
}));

const trip = {
  id: 42,
  ownerId: "owner-1",
  name: "Summer holiday",
  startDate: new Date("2025-06-10T00:00:00.000Z"),
  endDate: new Date("2025-06-15T00:00:00.000Z"),
  createdAt: new Date("2025-01-01T00:00:00.000Z"),
  updatedAt: new Date("2025-01-01T00:00:00.000Z"),
};

describe("TripCard", () => {
  it("renders the trip link, formatted dates, and actions for that trip", async () => {
    const component = await TripCard({ trip });
    renderWithProviders(component);

    expect(
      screen.getByRole("link", { name: "Summer holiday" }),
    ).toHaveAttribute("href", "/trips/42");
    expect(
      screen.getByText((text, element) => {
        return element?.tagName === "SPAN" && text.trim() === "Start:";
      }),
    ).toBeInTheDocument();
    expect(screen.getByText("formatted-2025-06-10")).toBeInTheDocument();
    expect(
      screen.getByText((text, element) => {
        return element?.tagName === "SPAN" && text.trim() === "End:";
      }),
    ).toBeInTheDocument();
    expect(screen.getByText("formatted-2025-06-15")).toBeInTheDocument();
    expect(screen.getByTestId("trip-card-actions")).toHaveAttribute(
      "data-trip-id",
      "42",
    );
    expect(getFormatter).toHaveBeenCalledTimes(1);
  });
});
