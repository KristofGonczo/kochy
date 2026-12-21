import UpdateTripDialog from "@/components/pages/trips/update-trip-dialog/update-trip-dialog";
import { createTestRouter, renderWithProviders } from "@/jest.setup";
import messages from "@/messages/en.json";
import { act } from "react";
import { screen, waitFor } from "@testing-library/react";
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
    onSelect?: (range: { from: Date; to: Date } | undefined) => void;
  }) => (
    <button
      type="button"
      onClick={() =>
        onSelect?.({
          from: new Date(2025, 5, 10),
          to: new Date(2025, 5, 15),
        })
      }
    >
      Select new dates
    </button>
  ),
}));

jest.mock("@/trpc/client", () => ({
  useTRPC: () => ({
    trips: {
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
  useMutation: (options: { onSuccess?: () => void }) => {
    currentMutationOptions = options;
    return mutationState;
  },
  useQueryClient: () => ({
    invalidateQueries: mockInvalidateQueries,
  }),
}));

const trip = {
  id: 42,
  ownerId: "user-1",
  name: "Summer holiday",
  startDate: "2025-06-01",
  endDate: "2025-06-08",
  createdAt: new Date("2025-01-01T00:00:00.000Z"),
  updatedAt: new Date("2025-01-01T00:00:00.000Z"),
};

function renderDialog(onOpenChange = jest.fn(), open = true) {
  return renderWithProviders(
    <UpdateTripDialog trip={trip} open={open} onOpenChange={onOpenChange} />,
    mockRouter,
  );
}

describe("UpdateTripDialog", () => {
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

  it("renders translated fields and the trip's current values", () => {
    renderDialog();

    expect(screen.getByRole("dialog")).toHaveTextContent(
      messages.UpdateTrip.title,
    );
    expect(screen.getByRole("textbox")).toHaveValue("Summer holiday");
    expect(
      screen.getByRole("button", { name: messages.UpdateTrip.cancel }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: messages.UpdateTrip.update }),
    ).toBeInTheDocument();
  });

  it("submits the trip id, edited name, and selected dates", async () => {
    const user = userEvent.setup();
    renderDialog();

    const nameInput = screen.getByRole("textbox");
    await user.clear(nameInput);
    await user.type(nameInput, "Updated holiday");
    await user.click(screen.getByRole("button", { name: "Select new dates" }));
    await user.click(
      screen.getByRole("button", { name: messages.UpdateTrip.update }),
    );

    expect(mutationState.mutate).toHaveBeenCalledWith({
      id: 42,
      name: "Updated holiday",
      from: "2025-06-10",
      to: "2025-06-15",
    });
  });

  it("sends whitespace-only names for backend validation", async () => {
    const user = userEvent.setup();
    renderDialog();

    const nameInput = screen.getByRole("textbox");
    await user.clear(nameInput);
    await user.type(nameInput, "   ");

    const updateButton = screen.getByRole("button", {
      name: messages.UpdateTrip.update,
    });
    expect(updateButton).toBeEnabled();
    await user.click(updateButton);

    expect(mutationState.mutate).toHaveBeenCalledWith({
      id: 42,
      name: "   ",
      from: "2025-06-01",
      to: "2025-06-08",
    });
  });

  it("shows the mutation error", () => {
    mutationState = {
      ...mutationState,
      error: new Error("Trip could not be updated"),
      isError: true,
    };
    renderDialog();

    expect(screen.getByText("Trip could not be updated")).toBeInTheDocument();
  });

  it("shows the pending state and disables saving", () => {
    mutationState = {
      ...mutationState,
      isPending: true,
    };
    renderDialog();

    expect(
      screen.getByRole("button", { name: messages.UpdateTrip.updating }),
    ).toBeDisabled();
  });

  it("resets the mutation and form when the dialog is cancelled", async () => {
    const onOpenChange = jest.fn();
    const user = userEvent.setup();
    renderDialog(onOpenChange);

    const nameInput = screen.getByRole("textbox");
    await user.clear(nameInput);
    await user.type(nameInput, "Temporary name");
    await user.click(
      screen.getByRole("button", { name: messages.UpdateTrip.cancel }),
    );

    expect(onOpenChange).toHaveBeenCalledWith(false);
    expect(mutationState.reset).toHaveBeenCalled();
    expect(nameInput).toHaveValue("Summer holiday");
  });

  it("invalidates the trip list, closes, resets, and refreshes after success", async () => {
    const onOpenChange = jest.fn();
    renderDialog(onOpenChange);

    await act(async () => {
      currentMutationOptions.onSuccess?.();
    });

    await waitFor(() => {
      expect(mockInvalidateQueries).toHaveBeenCalledWith({
        queryKey: ["trips", "list"],
      });
      expect(onOpenChange).toHaveBeenCalledWith(false);
      expect(mutationState.reset).toHaveBeenCalled();
      expect(mockRouter.refresh).toHaveBeenCalled();
    });
  });

  it("submits an empty name for backend validation", async () => {
    const user = userEvent.setup();
    renderDialog();
    await user.clear(screen.getByRole("textbox"));

    await user.click(
      screen.getByRole("button", { name: messages.UpdateTrip.update }),
    );

    expect(mutationState.mutate).toHaveBeenCalledWith({
      id: 42,
      name: "",
      from: "2025-06-01",
      to: "2025-06-08",
    });
  });

  it("does not render when closed", () => {
    renderDialog(jest.fn(), false);

    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });
});
