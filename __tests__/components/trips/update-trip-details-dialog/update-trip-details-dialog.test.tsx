import UpdateTripDetailsDialog from "@/components/pages/trips/update-trip-details-dialog/update-trip-details-dialog";
import { createTestRouter, renderWithProviders } from "@/jest.setup";
import { tripDetail } from "@/db/schema";
import messages from "@/messages/en.json";
import { fireEvent, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { InferSelectModel } from "drizzle-orm/table";

const mockMutationOptions = jest.fn();
const mockQueryKey = jest.fn((input: { tripId: number }) => [
  "tripDetails",
  "list",
  input,
]);
const mockInvalidateQueries = jest.fn();
const mockRouter = createTestRouter();

let mutationState: {
  error: Error | null;
  isError: boolean;
  isPending: boolean;
  mutateAsync: jest.Mock;
  reset: jest.Mock;
};

jest.mock("@/components/date-picker/date-picker", () => ({
  __esModule: true,
  default: ({
    name,
    defaultValue,
    defaultEndValue,
  }: {
    name?: string;
    defaultValue?: { from?: Date; to?: Date };
    defaultEndValue?: Date;
  }) => {
    const formatValue = (date: Date) =>
      `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}T${String(date.getHours()).padStart(2, "0")}:${String(date.getMinutes()).padStart(2, "0")}`;
    const endValue = defaultEndValue ?? defaultValue?.to;

    return (
      <>
        {defaultValue?.from && (
          <input
            type="text"
            aria-label="Start time"
            name={`${name}From`}
            defaultValue={formatValue(defaultValue.from)}
          />
        )}
        {endValue && (
          <input
            type="text"
            aria-label="End time"
            name={`${name}To`}
            defaultValue={formatValue(endValue)}
          />
        )}
      </>
    );
  },
}));

jest.mock("@/trpc/client", () => ({
  useTRPC: () => ({
    tripDetails: {
      update: {
        mutationOptions: mockMutationOptions,
      },
      list: {
        queryKey: mockQueryKey,
      },
    },
  }),
}));

jest.mock("@tanstack/react-query", () => ({
  useMutation: () => mutationState,
  useQueryClient: () => ({
    invalidateQueries: mockInvalidateQueries,
  }),
}));

const detail: InferSelectModel<typeof tripDetail> = {
  id: 42,
  tripId: 7,
  startTime: "2026-07-12 18:00:00",
  endTime: "2026-07-12 20:00:00",
  type: "NOTE",
  title: "Dinner",
  data: { text: "Dinner reservation" },
  createdAt: new Date("2026-01-01T00:00:00Z"),
  updatedAt: new Date("2026-01-01T00:00:00Z"),
};

describe("UpdateTripDetailsDialog", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mutationState = {
      error: null,
      isError: false,
      isPending: false,
      mutateAsync: jest.fn().mockResolvedValue(undefined),
      reset: jest.fn(),
    };
    mockMutationOptions.mockImplementation((options) => options);
  });

  it("prefills the existing detail and submits updates", async () => {
    const user = userEvent.setup();
    renderWithProviders(
      <UpdateTripDetailsDialog
        detail={detail}
        open
        onOpenChange={jest.fn()}
      />,
      mockRouter,
    );

    expect(
      screen.getByRole("textbox", {
        name: messages.UpdateTripDetailsDialog.detailTitle,
      }),
    ).toHaveValue("Dinner");
    expect(
      screen.getByRole("textbox", { name: messages.UpdateTripDetailsDialog.text }),
    ).toHaveValue("Dinner reservation");
    expect(document.querySelector('input[name="timeFrom"]')).toHaveValue(
      "2026-07-12T18:00",
    );
    expect(document.querySelector('input[name="timeTo"]')).toHaveValue(
      "2026-07-12T20:00",
    );
    fireEvent.change(
      screen.getByRole("textbox", {
        name: messages.UpdateTripDetailsDialog.detailTitle,
      }),
      { target: { value: "Updated dinner" } },
    );
    fireEvent.change(
      screen.getByRole("textbox", { name: messages.UpdateTripDetailsDialog.text }),
      { target: { value: "Updated **reservation**" } },
    );
    await user.click(
      screen.getByRole("button", {
        name: messages.UpdateTripDetailsDialog.save,
      }),
    );

    await waitFor(() =>
      expect(mutationState.mutateAsync).toHaveBeenCalledWith({
        id: 42,
        tripId: 7,
        title: "Updated dinner",
        startTime: "2026-07-12T18:00",
        endTime: "2026-07-12T20:00",
        type: "NOTE",
        data: { text: "Updated **reservation**" },
      }),
    );
    const onSuccess = mockMutationOptions.mock.calls[0][0].onSuccess;
    onSuccess();
    expect(mockQueryKey).toHaveBeenCalledWith({ tripId: 7 });
    expect(mockInvalidateQueries).toHaveBeenCalledWith({
      queryKey: ["tripDetails", "list", { tripId: 7 }],
    });
    expect(mockRouter.refresh).toHaveBeenCalled();
  });

  it("submits empty title and text for backend validation", async () => {
    const user = userEvent.setup();
    renderWithProviders(
      <UpdateTripDetailsDialog
        detail={detail}
        open
        onOpenChange={jest.fn()}
      />,
      mockRouter,
    );

    fireEvent.change(
      screen.getByRole("textbox", {
        name: messages.UpdateTripDetailsDialog.detailTitle,
      }),
      { target: { value: "" } },
    );
    fireEvent.change(
      screen.getByRole("textbox", { name: messages.UpdateTripDetailsDialog.text }),
      { target: { value: "" } },
    );
    await user.click(
      screen.getByRole("button", {
        name: messages.UpdateTripDetailsDialog.save,
      }),
    );

    expect(mutationState.mutateAsync).toHaveBeenCalledWith({
      id: 42,
      tripId: 7,
      title: "",
      startTime: "2026-07-12T18:00",
      endTime: "2026-07-12T20:00",
      type: "NOTE",
      data: { text: "" },
    });
  });

  it("preserves submitted fields and shows the error when an update fails", async () => {
    const user = userEvent.setup();
    mutationState.mutateAsync.mockRejectedValue(new Error("Update failed"));
    renderWithProviders(
      <UpdateTripDetailsDialog
        detail={detail}
        open
        onOpenChange={jest.fn()}
      />,
      mockRouter,
    );

    fireEvent.change(
      screen.getByRole("textbox", {
        name: messages.UpdateTripDetailsDialog.detailTitle,
      }),
      { target: { value: "Updated dinner" } },
    );
    fireEvent.change(
      screen.getByRole("textbox", { name: messages.UpdateTripDetailsDialog.text }),
      { target: { value: "Updated **reservation**" } },
    );
    fireEvent.change(screen.getByRole("textbox", { name: "Start time" }), {
      target: { value: "2026-07-12T19:00" },
    });
    fireEvent.change(screen.getByRole("textbox", { name: "End time" }), {
      target: { value: "2026-07-12T21:00" },
    });
    await user.click(
      screen.getByRole("button", {
        name: messages.UpdateTripDetailsDialog.save,
      }),
    );

    expect(await screen.findByRole("alert")).toHaveTextContent("Update failed");
    expect(
      screen.getByRole("textbox", {
        name: messages.UpdateTripDetailsDialog.detailTitle,
      }),
    ).toHaveValue("Updated dinner");
    expect(
      screen.getByRole("textbox", { name: messages.UpdateTripDetailsDialog.text }),
    ).toHaveValue("Updated **reservation**");
    expect(screen.getByRole("textbox", { name: "Start time" })).toHaveValue(
      "2026-07-12T19:00",
    );
    expect(screen.getByRole("textbox", { name: "End time" })).toHaveValue(
      "2026-07-12T21:00",
    );
    expect(mutationState.mutateAsync).toHaveBeenCalledWith(
      expect.objectContaining({
        startTime: "2026-07-12T19:00",
        endTime: "2026-07-12T21:00",
      }),
    );
  });

  it("opens directly on note details without allowing its type to change", async () => {
    renderWithProviders(
      <UpdateTripDetailsDialog
        detail={detail}
        open
        onOpenChange={jest.fn()}
      />,
      mockRouter,
    );
    expect(
      screen.getByRole("textbox", {
        name: messages.UpdateTripDetailsDialog.detailTitle,
      }),
    ).toBeInTheDocument();
    expect(screen.queryByRole("combobox")).not.toBeInTheDocument();
    expect(screen.getByLabelText(messages.UpdateTripDetailsDialog.preview))
      .toBeInTheDocument();
  });

  it("submits null times for an unscheduled trip detail", async () => {
    const user = userEvent.setup();
    renderWithProviders(
      <UpdateTripDetailsDialog
        detail={{ ...detail, startTime: null, endTime: null }}
        open
        onOpenChange={jest.fn()}
      />,
      mockRouter,
    );

    await user.click(
      screen.getByRole("button", {
        name: messages.UpdateTripDetailsDialog.save,
      }),
    );

    expect(mutationState.mutateAsync).toHaveBeenCalledWith({
      id: 42,
      tripId: 7,
      title: "Dinner",
      startTime: null,
      endTime: null,
      type: "NOTE",
      data: { text: "Dinner reservation" },
    });
  });

  it("preserves a trip detail that only has an end time", async () => {
    const user = userEvent.setup();
    renderWithProviders(
      <UpdateTripDetailsDialog
        detail={{ ...detail, startTime: null }}
        open
        onOpenChange={jest.fn()}
      />,
      mockRouter,
    );

    expect(document.querySelector('input[name="timeFrom"]')).toBeNull();
    expect(document.querySelector('input[name="timeTo"]')).toHaveValue(
      "2026-07-12T20:00",
    );
    await user.click(
      screen.getByRole("button", {
        name: messages.UpdateTripDetailsDialog.save,
      }),
    );

    expect(mutationState.mutateAsync).toHaveBeenCalledWith({
      id: 42,
      tripId: 7,
      title: "Dinner",
      startTime: null,
      endTime: "2026-07-12T20:00",
      type: "NOTE",
      data: { text: "Dinner reservation" },
    });
  });
});
