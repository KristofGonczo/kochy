import TripDetails from "@/components/pages/trips/trip-details/trip-details";
import { renderWithProviders } from "@/jest.setup";
import { screen } from "@testing-library/react";
import { InferSelectModel } from "drizzle-orm/table";
import { tripDetail } from "@/db/schema";

jest.mock(
  "@/components/pages/trips/new-trip-details-dialog/new-trip-details-dialog",
  () => ({
    __esModule: true,
    default: ({ triggerLabel }: { triggerLabel: string }) => (
      <button>{triggerLabel}</button>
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

const createTripDetail = (
  id: number,
  data: InferSelectModel<typeof tripDetail>["data"],
): InferSelectModel<typeof tripDetail> => ({
  id,
  tripId: 7,
  startTime: "2026-07-12 10:00:00",
  endTime: "2026-07-12 12:00:00",
  type: "NOTE",
  title: `Detail ${id}`,
  data,
  createdAt: new Date("2026-01-01T00:00:00Z"),
  updatedAt: new Date("2026-01-01T00:00:00Z"),
});

describe("TripDetails", () => {
  it("renders a shadcn empty state when there are no trip details", () => {
    const { container } = renderWithProviders(
      <TripDetails
        tripDetails={[]}
        emptyMessage="No details for this day."
        addItemLabel="Add itinerary item"
        tripId={7}
        defaultDate="2026-07-12"
      />,
    );

    expect(container.querySelector('[data-slot="empty"]')).toHaveClass(
      "border",
      "border-dashed",
    );
    expect(
      screen.getByText("No details for this day.", {
        selector: '[data-slot="empty-description"]',
      }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Add itinerary item" }),
    ).toBeInTheDocument();
    expect(container.querySelector('[data-slot="card"]')).not.toBeInTheDocument();
  });

  it("renders one card per detail with its title and note text", () => {
    const { container } = renderWithProviders(
      <TripDetails
        tripDetails={[
          createTripDetail(1, { text: "First note", tags: ["food", "museum"] }),
          createTripDetail(2, { text: "Second note" }),
        ]}
        emptyMessage="No details for this day."
        addItemLabel="Add itinerary item"
      />,
    );

    expect(container.querySelectorAll('[data-slot="card"]')).toHaveLength(2);
    expect(screen.getByText("Detail 1")).toBeInTheDocument();
    expect(screen.getByText("Detail 2")).toBeInTheDocument();
    expect(screen.getByText("First note")).toBeInTheDocument();
    expect(screen.getByText("Second note")).toBeInTheDocument();
    expect(container.querySelector('[data-slot="empty"]')).not.toBeInTheDocument();
  });
});
