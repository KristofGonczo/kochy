import NewTripDetailsDialog from "@/components/pages/trips/new-trip-details-dialog/new-trip-details-dialog";
import { createTestRouter, renderWithProviders } from "@/jest.setup";
import messages from "@/messages/en.json";
import { fireEvent, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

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
        <input
          type="text"
          aria-label="Start time"
          name={`${name}From`}
          defaultValue={defaultValue?.from ? formatValue(defaultValue.from) : ""}
        />
        <input
          type="text"
          aria-label="End time"
          name={`${name}To`}
          defaultValue={endValue ? formatValue(endValue) : ""}
        />
      </>
    );
  },
}));

jest.mock("@/trpc/client", () => ({
  useTRPC: () => ({
    tripDetails: {
      create: {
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

describe("NewTripDetailsDialog", () => {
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

  it("shows future trip detail types as disabled options", async () => {
    const user = userEvent.setup();
    renderWithProviders(
      <NewTripDetailsDialog tripId={7} defaultDate={null} />,
      mockRouter,
    );

    await user.click(
      screen.getByRole("button", { name: messages.NewTripDetailsDialog.open }),
    );

    expect(
      screen.getByRole("radio", {
        name: messages.NewTripDetailsDialog.note,
      }),
    ).toBeEnabled();
    for (const label of [
      messages.NewTripDetailsDialog.transfer,
      messages.NewTripDetailsDialog.lodging,
      messages.NewTripDetailsDialog.activity,
    ]) {
      expect(screen.getByRole("radio", { name: label })).toBeDisabled();
    }
  });

  it("submits the trip detail using form data", async () => {
    const user = userEvent.setup();
    renderWithProviders(
      <NewTripDetailsDialog tripId={7} defaultDate="2026-07-10" />,
      mockRouter,
    );

    await user.click(screen.getByRole("button", { name: messages.NewTripDetailsDialog.open }));
    expect(screen.queryByRole("textbox")).not.toBeInTheDocument();
    const noteType = screen.getByRole("radio", {
      name: messages.NewTripDetailsDialog.note,
    });
    expect(noteType).toBeChecked();
    await user.click(noteType);
    await user.click(
      screen.getByRole("button", { name: messages.NewTripDetailsDialog.continue }),
    );
    fireEvent.change(
      screen.getByRole("textbox", {
        name: messages.NewTripDetailsDialog.detailTitle,
      }),
      { target: { value: "Lisbon dinner" } },
    );
    fireEvent.change(
      screen.getByRole("textbox", {
        name: messages.NewTripDetailsDialog.text,
      }),
      {
        target: { value: "A **note**" },
      },
    );
    await user.click(
      screen.getByRole("button", { name: messages.NewTripDetailsDialog.save }),
    );

    await waitFor(() =>
      expect(mutationState.mutateAsync).toHaveBeenCalledWith({
        tripId: 7,
        title: "Lisbon dinner",
        startTime: "2026-07-10T00:00",
        endTime: "2026-07-10T00:00",
        type: "NOTE",
        data: { text: "A **note**" },
      }),
    );
  });

  it("preserves submitted fields and shows the error when creation fails", async () => {
    const user = userEvent.setup();
    mutationState.mutateAsync.mockRejectedValue(new Error("Create failed"));
    renderWithProviders(
      <NewTripDetailsDialog tripId={7} defaultDate="2026-07-10" />,
      mockRouter,
    );

    await user.click(
      screen.getByRole("button", { name: messages.NewTripDetailsDialog.open }),
    );
    await user.click(
      screen.getByRole("button", { name: messages.NewTripDetailsDialog.continue }),
    );
    fireEvent.change(
      screen.getByRole("textbox", {
        name: messages.NewTripDetailsDialog.detailTitle,
      }),
      { target: { value: "Lisbon dinner" } },
    );
    fireEvent.change(
      screen.getByRole("textbox", { name: messages.NewTripDetailsDialog.text }),
      { target: { value: "A **note**" } },
    );
    fireEvent.change(screen.getByRole("textbox", { name: "Start time" }), {
      target: { value: "2026-07-10T18:00" },
    });
    fireEvent.change(screen.getByRole("textbox", { name: "End time" }), {
      target: { value: "2026-07-10T20:00" },
    });
    await user.click(
      screen.getByRole("button", { name: messages.NewTripDetailsDialog.save }),
    );

    expect(await screen.findByRole("alert")).toHaveTextContent("Create failed");
    expect(
      screen.getByRole("textbox", {
        name: messages.NewTripDetailsDialog.detailTitle,
      }),
    ).toHaveValue("Lisbon dinner");
    expect(
      screen.getByRole("textbox", { name: messages.NewTripDetailsDialog.text }),
    ).toHaveValue("A **note**");
    expect(screen.getByRole("textbox", { name: "Start time" })).toHaveValue(
      "2026-07-10T18:00",
    );
    expect(screen.getByRole("textbox", { name: "End time" })).toHaveValue(
      "2026-07-10T20:00",
    );
  });

  it("shows a Markdown preview on the details page", async () => {
    const user = userEvent.setup();
    renderWithProviders(
      <NewTripDetailsDialog tripId={7} defaultDate={null} />,
      mockRouter,
    );

    await user.click(screen.getByRole("button", { name: messages.NewTripDetailsDialog.open }));
    await user.click(
      screen.getByRole("button", { name: messages.NewTripDetailsDialog.continue }),
    );
    fireEvent.change(
      screen.getByRole("textbox", {
        name: messages.NewTripDetailsDialog.text,
      }),
      { target: { value: "**formatted note**" } },
    );

    expect(screen.getByLabelText(messages.NewTripDetailsDialog.preview))
      .toHaveTextContent("**formatted note**");
  });
});
