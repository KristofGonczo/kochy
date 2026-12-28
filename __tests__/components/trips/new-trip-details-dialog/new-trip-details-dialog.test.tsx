import NewTripDetailsDialog from "@/components/pages/trips/new-trip-details-dialog/new-trip-details-dialog";
import { createTestRouter, renderWithProviders } from "@/jest.setup";
import messages from "@/messages/en.json";
import { fireEvent, screen } from "@testing-library/react";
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
      mutate: jest.fn(),
      reset: jest.fn(),
    };
    mockMutationOptions.mockImplementation((options) => options);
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

    expect(mutationState.mutate).toHaveBeenCalledWith({
      tripId: 7,
      title: "Lisbon dinner",
      startTime: "2026-07-10T00:00",
      endTime: "2026-07-10T00:00",
      type: "NOTE",
      data: { text: "A **note**" },
    });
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
