import UpdateTripDetailsDialog from "@/components/pages/trips/update-trip-details-dialog/update-trip-details-dialog";
import { createTestRouter, renderWithProviders } from "@/jest.setup";
import { tripDetail } from "@/db/schema";
import messages from "@/messages/en.json";
import { fireEvent, screen } from "@testing-library/react";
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
  mutate: jest.Mock;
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
            type="hidden"
            name={`${name}From`}
            value={formatValue(defaultValue.from)}
            readOnly
          />
        )}
        {endValue && (
          <input
            type="hidden"
            name={`${name}To`}
            value={formatValue(endValue)}
            readOnly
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
      mutate: jest.fn(),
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

    expect(screen.getByRole("textbox")).toHaveValue(
      JSON.stringify(detail.data, null, 2),
    );
    expect(document.querySelector('input[name="timeFrom"]')).toHaveValue(
      "2026-07-12T18:00",
    );
    expect(document.querySelector('input[name="timeTo"]')).toHaveValue(
      "2026-07-12T20:00",
    );
    fireEvent.change(screen.getByRole("textbox"), {
      target: { value: '{"text":"Updated reservation"}' },
    });
    await user.click(
      screen.getByRole("button", {
        name: messages.UpdateTripDetailsDialog.save,
      }),
    );

    expect(mutationState.mutate).toHaveBeenCalledWith({
      id: 42,
      tripId: 7,
      startTime: "2026-07-12T18:00",
      endTime: "2026-07-12T20:00",
      type: "NOTE",
      data: { text: "Updated reservation" },
    });

    const onSuccess = mockMutationOptions.mock.calls[0][0].onSuccess;
    onSuccess();
    expect(mockQueryKey).toHaveBeenCalledWith({ tripId: 7 });
    expect(mockInvalidateQueries).toHaveBeenCalledWith({
      queryKey: ["tripDetails", "list", { tripId: 7 }],
    });
    expect(mockRouter.refresh).toHaveBeenCalled();
  });

  it("shows a validation error instead of submitting invalid JSON", async () => {
    const user = userEvent.setup();
    renderWithProviders(
      <UpdateTripDetailsDialog
        detail={detail}
        open
        onOpenChange={jest.fn()}
      />,
      mockRouter,
    );
    fireEvent.change(screen.getByRole("textbox"), {
      target: { value: "invalid json" },
    });

    await user.click(
      screen.getByRole("button", {
        name: messages.UpdateTripDetailsDialog.save,
      }),
    );

    expect(mutationState.mutate).not.toHaveBeenCalled();
    expect(screen.getByRole("alert")).toHaveTextContent(
      messages.UpdateTripDetailsDialog.invalidJson,
    );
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

    expect(mutationState.mutate).toHaveBeenCalledWith({
      id: 42,
      tripId: 7,
      startTime: null,
      endTime: null,
      type: "NOTE",
      data: detail.data,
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

    expect(mutationState.mutate).toHaveBeenCalledWith({
      id: 42,
      tripId: 7,
      startTime: null,
      endTime: "2026-07-12T20:00",
      type: "NOTE",
      data: detail.data,
    });
  });
});
