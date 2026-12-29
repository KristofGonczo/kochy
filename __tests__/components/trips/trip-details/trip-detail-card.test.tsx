import TripDetailCard from "@/components/pages/trips/trip-details/trip-detail-card";
import { renderWithProviders } from "@/jest.setup";
import { tripDetail } from "@/db/schema";
import messages from "@/messages/en.json";
import { fireEvent, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { InferSelectModel } from "drizzle-orm/table";

jest.mock(
  "@/components/pages/trips/delete-trip-detail-dialog/delete-trip-detail-dialog",
  () => ({
    __esModule: true,
    default: ({
      detailId,
      tripId,
      open,
    }: {
      detailId: number;
      tripId: number;
      open: boolean;
    }) => (
      <div
        data-testid="delete-trip-detail-dialog"
        data-detail-id={detailId}
        data-trip-id={tripId}
        data-open={String(open)}
      />
    ),
  }),
);

jest.mock(
  "@/components/pages/trips/update-trip-details-dialog/update-trip-details-dialog",
  () => ({
    __esModule: true,
    default: ({
      detail,
      open,
    }: {
      detail: InferSelectModel<typeof tripDetail>;
      open: boolean;
    }) => (
      <div
        data-testid="update-trip-detail-dialog"
        data-detail-id={detail.id}
        data-open={String(open)}
      />
    ),
  }),
);

const detail: InferSelectModel<typeof tripDetail> = {
  id: 42,
  tripId: 7,
  startTime: "2026-07-12 18:00:00",
  endTime: "2026-07-12 20:00:00",
  type: "NOTE",
  title: "Dinner with friends",
  data: { text: "Dinner reservation" },
  createdAt: new Date("2026-01-01T00:00:00Z"),
  updatedAt: new Date("2026-01-01T00:00:00Z"),
};

describe("TripDetailCard", () => {
  it("does not repeat the end time when it matches the start time", () => {
    const { container } = renderWithProviders(
      <TripDetailCard detail={{ ...detail, endTime: detail.startTime }} />,
    );

    const cardTitle = container.querySelector('[data-slot="card-title"]');
    expect(cardTitle).toBeInTheDocument();
    expect(cardTitle).not.toHaveTextContent(" - ");
  });

  it("renders Markdown source for note content", () => {
    renderWithProviders(
      <TripDetailCard detail={{ ...detail, data: { text: "A **bold** note" } }} />,
    );

    expect(screen.getByText("A **bold** note")).toBeInTheDocument();
  });

  it("opens the delete confirmation for the selected detail", async () => {
    const user = userEvent.setup();
    renderWithProviders(<TripDetailCard detail={detail} />);

    expect(
      screen.getByText("Dinner with friends", {
        selector: '[data-slot="card-title"]',
      }),
    ).toBeInTheDocument();
    expect(screen.queryByText("NOTE")).not.toBeInTheDocument();
    expect(screen.getByText(/Dinner reservation/)).toBeInTheDocument();
    expect(screen.getByTestId("delete-trip-detail-dialog")).toHaveAttribute(
      "data-open",
      "false",
    );

    fireEvent.keyDown(
      screen.getByRole("button", {
        name: messages.TripDetailCardActions.moreActions,
      }),
      { key: "ArrowDown" },
    );
    await user.click(
      screen.getByRole("menuitem", {
        name: messages.TripDetailCardActions.delete,
      }),
    );

    expect(screen.getByTestId("delete-trip-detail-dialog")).toHaveAttribute(
      "data-open",
      "true",
    );
    expect(screen.getByTestId("delete-trip-detail-dialog")).toHaveAttribute(
      "data-detail-id",
      "42",
    );
    expect(screen.getByTestId("delete-trip-detail-dialog")).toHaveAttribute(
      "data-trip-id",
      "7",
    );
  });

  it("opens the edit dialog for the selected detail", async () => {
    const user = userEvent.setup();
    renderWithProviders(<TripDetailCard detail={detail} />);

    fireEvent.keyDown(
      screen.getByRole("button", {
        name: messages.TripDetailCardActions.moreActions,
      }),
      { key: "ArrowDown" },
    );
    await user.click(
      screen.getByRole("menuitem", {
        name: messages.TripDetailCardActions.edit,
      }),
    );

    expect(screen.getByTestId("update-trip-detail-dialog")).toHaveAttribute(
      "data-open",
      "true",
    );
    expect(screen.getByTestId("update-trip-detail-dialog")).toHaveAttribute(
      "data-detail-id",
      "42",
    );
  });
});
