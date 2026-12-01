import DeleteTripDialog from "@/components/pages/trips/delete-trip-dialog/delete-trip-dialog";
import { createTestRouter, renderWithProviders } from "@/jest.setup";
import messages from "@/messages/en.json";
import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { act } from "react";

const mockMutationOptions = jest.fn();
const mockQueryKey = jest.fn(() => ["trips", "list"]);
const mockInvalidateQueries = jest.fn();
const mockRouter = createTestRouter();

let mutationState: {
  isPending: boolean;
  mutate: jest.Mock;
};
let currentMutationOptions: { onSuccess?: () => void } = {};

jest.mock("@/trpc/client", () => ({
  useTRPC: () => ({
    trips: {
      delete: {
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

describe("DeleteTripDialog", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    currentMutationOptions = {};
    mutationState = {
      isPending: false,
      mutate: jest.fn(),
    };
    mockMutationOptions.mockImplementation(
      (options: { onSuccess?: () => void }) => options,
    );
  });

  it("renders the translated delete confirmation", () => {
    renderWithProviders(
      <DeleteTripDialog
        tripId={42}
        tripName="Summer holiday"
        open
        onOpenChange={jest.fn()}
      />,
      mockRouter,
    );

    expect(screen.getByRole("dialog")).toHaveTextContent(
      messages.DeleteTripDialog.title,
    );
    expect(
      screen.getByText(
        "Are you sure you want to delete the trip: Summer holiday? This action cannot be undone.",
      ),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: messages.DeleteTripDialog.cancel }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: messages.DeleteTripDialog.delete }),
    ).toBeInTheDocument();
  });

  it("submits the trip id when delete is clicked", async () => {
    const user = userEvent.setup();
    renderWithProviders(
      <DeleteTripDialog
        tripId={42}
        tripName="Summer holiday"
        open
        onOpenChange={jest.fn()}
      />,
      mockRouter,
    );

    await user.click(
      screen.getByRole("button", { name: messages.DeleteTripDialog.delete }),
    );

    expect(mutationState.mutate).toHaveBeenCalledWith({ id: 42 });
  });

  it("shows the pending state and disables delete", () => {
    mutationState = {
      ...mutationState,
      isPending: true,
    };
    renderWithProviders(
      <DeleteTripDialog
        tripId={42}
        tripName="Summer holiday"
        open
        onOpenChange={jest.fn()}
      />,
      mockRouter,
    );

    expect(
      screen.getByRole("button", {
        name: messages.DeleteTripDialog.deleting,
      }),
    ).toBeDisabled();
  });

  it("calls onOpenChange(false) when cancel is clicked", async () => {
    const onOpenChange = jest.fn();
    const user = userEvent.setup();
    renderWithProviders(
      <DeleteTripDialog
        tripId={42}
        tripName="Summer holiday"
        open
        onOpenChange={onOpenChange}
      />,
      mockRouter,
    );

    await user.click(
      screen.getByRole("button", { name: messages.DeleteTripDialog.cancel }),
    );

    expect(onOpenChange.mock.calls[0][0]).toBe(false);
  });

  it("invalidates the trip list, closes, and refreshes after success", async () => {
    const onOpenChange = jest.fn();
    renderWithProviders(
      <DeleteTripDialog
        tripId={42}
        tripName="Summer holiday"
        open
        onOpenChange={onOpenChange}
      />,
      mockRouter,
    );

    await act(async () => {
      currentMutationOptions.onSuccess?.();
    });

    await waitFor(() => {
      expect(mockInvalidateQueries).toHaveBeenCalledWith({
        queryKey: ["trips", "list"],
      });
      expect(onOpenChange).toHaveBeenCalledWith(false);
      expect(mockRouter.refresh).toHaveBeenCalled();
    });
  });

  it("does not render when closed", () => {
    renderWithProviders(
      <DeleteTripDialog
        tripId={42}
        tripName="Summer holiday"
        open={false}
        onOpenChange={jest.fn()}
      />,
      mockRouter,
    );

    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });
});
