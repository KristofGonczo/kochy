import DeleteTripDetailDialog from "@/components/pages/trips/delete-trip-detail-dialog/delete-trip-detail-dialog";
import { createTestRouter, renderWithProviders } from "@/jest.setup";
import messages from "@/messages/en.json";
import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { act } from "react";

const mockMutationOptions = jest.fn();
const mockQueryKey = jest.fn(() => ["tripDetails", "list", 7]);
const mockInvalidateQueries = jest.fn();
const mockRouter = createTestRouter();

let mutationState: {
  isPending: boolean;
  isError: boolean;
  error: Error | null;
  mutate: jest.Mock;
  reset: jest.Mock;
};
let currentMutationOptions: { onSuccess?: () => void } = {};

jest.mock("@/trpc/client", () => ({
  useTRPC: () => ({
    tripDetails: {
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

describe("DeleteTripDetailDialog", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    currentMutationOptions = {};
    mutationState = {
      isPending: false,
      isError: false,
      error: null,
      mutate: jest.fn(),
      reset: jest.fn(),
    };
    mockMutationOptions.mockImplementation(
      (options: { onSuccess?: () => void }) => options,
    );
  });

  it("renders the confirmation dialog with cancel and delete actions", () => {
    renderWithProviders(
      <DeleteTripDetailDialog
        detailId={42}
        tripId={7}
        open
        onOpenChange={jest.fn()}
      />,
      mockRouter,
    );

    expect(screen.getByRole("dialog")).toHaveTextContent(
      messages.DeleteTripDetailDialog.title,
    );
    expect(
      screen.getByText(messages.DeleteTripDetailDialog.description),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", {
        name: messages.DeleteTripDetailDialog.cancel,
      }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", {
        name: messages.DeleteTripDetailDialog.delete,
      }),
    ).toBeInTheDocument();
  });

  it("submits the detail id when delete is clicked", async () => {
    const user = userEvent.setup();
    renderWithProviders(
      <DeleteTripDetailDialog
        detailId={42}
        tripId={7}
        open
        onOpenChange={jest.fn()}
      />,
      mockRouter,
    );

    await user.click(
      screen.getByRole("button", {
        name: messages.DeleteTripDetailDialog.delete,
      }),
    );

    expect(mutationState.mutate).toHaveBeenCalledWith({ id: 42 });
  });

  it("disables delete while pending and displays mutation errors", () => {
    mutationState = {
      ...mutationState,
      isPending: true,
      isError: true,
      error: new Error("Unable to delete detail."),
    };
    renderWithProviders(
      <DeleteTripDetailDialog
        detailId={42}
        tripId={7}
        open
        onOpenChange={jest.fn()}
      />,
      mockRouter,
    );

    expect(
      screen.getByRole("button", {
        name: messages.DeleteTripDetailDialog.deleting,
      }),
    ).toBeDisabled();
    expect(screen.getByRole("alert")).toHaveTextContent(
      "Unable to delete detail.",
    );
  });

  it("closes on cancel and resets the mutation", async () => {
    const onOpenChange = jest.fn();
    const user = userEvent.setup();
    renderWithProviders(
      <DeleteTripDetailDialog
        detailId={42}
        tripId={7}
        open
        onOpenChange={onOpenChange}
      />,
      mockRouter,
    );

    await user.click(
      screen.getByRole("button", {
        name: messages.DeleteTripDetailDialog.cancel,
      }),
    );

    expect(onOpenChange).toHaveBeenCalledWith(false);
    expect(mutationState.reset).toHaveBeenCalled();
  });

  it("invalidates the trip detail list, closes, and refreshes after success", async () => {
    const onOpenChange = jest.fn();
    renderWithProviders(
      <DeleteTripDetailDialog
        detailId={42}
        tripId={7}
        open
        onOpenChange={onOpenChange}
      />,
      mockRouter,
    );

    await act(async () => {
      currentMutationOptions.onSuccess?.();
    });

    await waitFor(() => {
      expect(mockQueryKey).toHaveBeenCalledWith({ tripId: 7 });
      expect(mockInvalidateQueries).toHaveBeenCalledWith({
        queryKey: ["tripDetails", "list", 7],
      });
      expect(onOpenChange).toHaveBeenCalledWith(false);
      expect(mockRouter.refresh).toHaveBeenCalled();
    });
  });
});
