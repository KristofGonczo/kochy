import TripCardActions from "@/components/pages/trips/trip-card/trip-card-actions";
import { renderWithProviders } from "@/jest.setup";
import messages from "@/messages/en.json";
import { fireEvent, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

jest.mock("@/components/pages/trips/update-trip-dialog/update-trip-dialog", () => ({
  __esModule: true,
  default: ({
    trip,
    open,
  }: {
    trip: { id: number };
    open: boolean;
  }) => (
    <div
      data-testid="update-trip-dialog"
      data-trip-id={trip.id}
      data-open={String(open)}
    />
  ),
}));

jest.mock("@/components/pages/trips/delete-trip-dialog/delete-trip-dialog", () => ({
  __esModule: true,
  default: ({
    tripId,
    tripName,
    open,
  }: {
    tripId: number;
    tripName: string;
    open: boolean;
  }) => (
    <div
      data-testid="delete-trip-dialog"
      data-trip-id={tripId}
      data-trip-name={tripName}
      data-open={String(open)}
    />
  ),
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

describe("TripCardActions", () => {
  it("opens the edit dialog with the selected trip", async () => {
    const user = userEvent.setup();
    renderWithProviders(<TripCardActions trip={trip} />);

    expect(screen.getByTestId("update-trip-dialog")).toHaveAttribute(
      "data-open",
      "false",
    );
    expect(screen.getByTestId("update-trip-dialog")).toHaveAttribute(
      "data-trip-id",
      "42",
    );

    fireEvent.keyDown(screen.getByRole("button"), { key: "ArrowDown" });
    await user.click(
      screen.getByRole("menuitem", { name: messages.TripCardActions.edit }),
    );

    expect(screen.getByTestId("update-trip-dialog")).toHaveAttribute(
      "data-open",
      "true",
    );
    expect(screen.getByTestId("delete-trip-dialog")).toHaveAttribute(
      "data-open",
      "false",
    );
  });

  it("opens the delete dialog with the selected trip id and name", async () => {
    const user = userEvent.setup();
    renderWithProviders(<TripCardActions trip={trip} />);

    fireEvent.keyDown(screen.getByRole("button"), { key: "ArrowDown" });
    await user.click(
      screen.getByRole("menuitem", { name: messages.TripCardActions.delete }),
    );

    expect(screen.getByTestId("delete-trip-dialog")).toHaveAttribute(
      "data-open",
      "true",
    );
    expect(screen.getByTestId("delete-trip-dialog")).toHaveAttribute(
      "data-trip-id",
      "42",
    );
    expect(screen.getByTestId("delete-trip-dialog")).toHaveAttribute(
      "data-trip-name",
      "Summer holiday",
    );
    expect(screen.getByTestId("update-trip-dialog")).toHaveAttribute(
      "data-open",
      "false",
    );
  });
});
