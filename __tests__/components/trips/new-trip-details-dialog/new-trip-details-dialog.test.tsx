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
  }: {
    name?: string;
    defaultValue?: Date;
  }) => (
    <input
      type="hidden"
      name={name}
    value={
      defaultValue
        ? `${defaultValue.getFullYear()}-${String(defaultValue.getMonth() + 1).padStart(2, "0")}-${String(defaultValue.getDate()).padStart(2, "0")}`
        : ""
    }
      readOnly
    />
  ),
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
      <NewTripDetailsDialog tripId={7} date="2026-07-10" />,
      mockRouter,
    );

    await user.click(screen.getByRole("button", { name: messages.NewTripDetailsDialog.open }));
    fireEvent.change(screen.getByRole("textbox"), {
      target: { value: '{"text":"A note"}' },
    });
    await user.click(
      screen.getByRole("button", { name: messages.NewTripDetailsDialog.save }),
    );

    expect(mutationState.mutate).toHaveBeenCalledWith({
      tripId: 7,
      date: "2026-07-10",
      type: "NOTE",
      data: '{"text":"A note"}',
    });
  });
});
