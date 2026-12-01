import NewTripDialog from "@/components/pages/trips/new-trip-dialog/new-trip-dialog";
import { createTestRouter, renderWithProviders } from "@/jest.setup";
import messages from "@/messages/en.json";
import { act } from "react";
import { fireEvent, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

const mockMutationOptions = jest.fn();
const mockQueryKey = jest.fn(() => ["trips", "list"]);
const mockInvalidateQueries = jest.fn();
const mockRouter = createTestRouter();

let mutationState: {
  error: Error | null;
  isError: boolean;
  isPending: boolean;
  mutate: jest.Mock;
  reset: jest.Mock;
};
let currentMutationOptions: { onSuccess?: () => void } = {};

jest.mock("@/components/date-picker/date-picker", () => ({
  __esModule: true,
  default: ({
    onSelect,
  }: {
    onSelect?: (range: { from: Date; to: Date }) => void;
  }) => (
    <button
      type="button"
      onClick={() =>
        onSelect?.({
          from: new Date("2025-06-10T00:00:00.000Z"),
          to: new Date("2025-06-15T00:00:00.000Z"),
        })
      }
    >
      Select dates
    </button>
  ),
}));

jest.mock("@/trpc/client", () => ({
  useTRPC: () => ({
    trips: {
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
  useMutation: (options: { onSuccess?: () => void }) => {
    currentMutationOptions = options;
    return mutationState;
  },
  useQueryClient: () => ({
    invalidateQueries: mockInvalidateQueries,
  }),
}));

describe("NewTripDialog", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    currentMutationOptions = {};
    mutationState = {
      error: null,
      isError: false,
      isPending: false,
      mutate: jest.fn(),
      reset: jest.fn(),
    };
    mockMutationOptions.mockImplementation(
      (options: { onSuccess?: () => void }) => options,
    );
  });

  it("opens the dialog with translated fields and actions", async () => {
    const user = userEvent.setup();
    renderWithProviders(<NewTripDialog triggerLabel="New trip" />, mockRouter);

    await user.click(
      screen.getByRole("button", { name: messages.NewTrip.open }),
    );

    expect(screen.getByRole("dialog")).toHaveTextContent(
      messages.NewTrip.title,
    );
    expect(screen.getByRole("textbox")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: messages.NewTrip.cancel })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: messages.NewTrip.create })).toBeInTheDocument();
  });

  it("submits the trip name and selected date range", async () => {
    const user = userEvent.setup();
    renderWithProviders(<NewTripDialog />, mockRouter);

    await user.click(screen.getByRole("button", { name: messages.NewTrip.open }));
    await user.type(
      screen.getByRole("textbox"),
      "Summer holiday",
    );
    await user.click(screen.getByRole("button", { name: "Select dates" }));
    await user.click(
      screen.getByRole("button", { name: messages.NewTrip.create }),
    );

    expect(mutationState.mutate).toHaveBeenCalledWith({
      name: "Summer holiday",
      from: "2025-06-10T00:00:00.000Z",
      to: "2025-06-15T00:00:00.000Z",
    });
  });

  it("shows the mutation error", async () => {
    mutationState = {
      ...mutationState,
      error: new Error("Trip could not be created"),
      isError: true,
    };
    const user = userEvent.setup();
    renderWithProviders(<NewTripDialog />, mockRouter);

    await user.click(screen.getByRole("button", { name: messages.NewTrip.open }));

    expect(screen.getByText("Trip could not be created")).toBeInTheDocument();
  });

  it("refreshes the trip list and closes after a successful creation", async () => {
    const user = userEvent.setup();
    renderWithProviders(<NewTripDialog />, mockRouter);

    await user.click(screen.getByRole("button", { name: messages.NewTrip.open }));
    await act(async () => {
      currentMutationOptions.onSuccess?.();
    });

    await waitFor(() => {
      expect(mockInvalidateQueries).toHaveBeenCalledWith({
        queryKey: ["trips", "list"],
      });
      expect(mockRouter.refresh).toHaveBeenCalled();
    });
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("resets the mutation and form when the dialog is cancelled", async () => {
    const user = userEvent.setup();
    renderWithProviders(<NewTripDialog />, mockRouter);

    await user.click(screen.getByRole("button", { name: messages.NewTrip.open }));
    const nameInput = screen.getByRole("textbox");
    await user.type(nameInput, "Temporary trip");
    await user.click(
      screen.getByRole("button", { name: messages.NewTrip.cancel }),
    );
    await user.click(screen.getByRole("button", { name: messages.NewTrip.open }));

    expect(mutationState.reset).toHaveBeenCalled();
    expect(
      screen.getByRole("textbox"),
    ).toHaveValue("");
  });

  it("does not submit an empty required name", async () => {
    const user = userEvent.setup();
    renderWithProviders(<NewTripDialog />, mockRouter);

    await user.click(screen.getByRole("button", { name: messages.NewTrip.open }));
    fireEvent.click(
      screen.getByRole("button", { name: messages.NewTrip.create }),
    );

    expect(mutationState.mutate).not.toHaveBeenCalled();
  });
});
