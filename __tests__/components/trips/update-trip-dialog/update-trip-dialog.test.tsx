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
  mutateAsync: jest.Mock;
  reset: jest.Mock;
};
let currentMutationOptions: { onSuccess?: () => void } = {};

jest.mock("@/components/date-picker/date-picker", () => {
  const { useState } = jest.requireActual<typeof import("react")>("react");
  const formatDate = (date: Date | undefined) =>
    date
      ? `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`
      : "";

  function MockDatePicker({
    defaultValue,
    name,
  }: {
    defaultValue?: { from?: Date; to?: Date };
    name?: string;
  }) {
    const [selected, setSelected] = useState(defaultValue);

    return (
      <>
        <output data-testid="selected-dates">
          {selected?.from?.toDateString()} - {selected?.to?.toDateString()}
        </output>
        <input
          type="hidden"
          name={`${name}From`}
          value={formatDate(selected?.from)}
          readOnly
        />
        <input
          type="hidden"
          name={`${name}To`}
          value={formatDate(selected?.to)}
          readOnly
        />
        <button
          type="button"
          onClick={() =>
            setSelected({
              from: new Date(2025, 5, 10),
              to: new Date(2025, 5, 15),
            })
          }
        >
          Select new dates
        </button>
      </>
    );
  }

  return {
    __esModule: true,
    default: MockDatePicker,
  };
});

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
      mutateAsync: jest.fn().mockResolvedValue(undefined),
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

    await waitFor(() => {
      expect(mutationState.mutateAsync).toHaveBeenCalledWith({
        id: 42,
        name: "Updated holiday",
        from: "2025-06-10",
        to: "2025-06-15",
      });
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

    await waitFor(() => {
      expect(mutationState.mutateAsync).toHaveBeenCalledWith({
        id: 42,
        name: "   ",
        from: "2025-06-01",
        to: "2025-06-08",
      });
    });
  });

  it("shows the mutation error and preserves the submitted values", async () => {
    mutationState.mutateAsync.mockRejectedValue(
      new Error("Trip could not be updated"),
    );
    const user = userEvent.setup();
    renderDialog();

    const nameInput = screen.getByRole("textbox");
    await user.clear(nameInput);
    await user.type(nameInput, "Updated holiday");
    await user.click(screen.getByRole("button", { name: "Select new dates" }));
    const selectedDates = screen.getByTestId("selected-dates").textContent;
    await user.click(
      screen.getByRole("button", { name: messages.UpdateTrip.update }),
    );

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Trip could not be updated",
    );
    expect(screen.getByRole("textbox")).toHaveValue("Updated holiday");
    expect(screen.getByTestId("selected-dates")).toHaveTextContent(
      selectedDates ?? "",
    );
  });

  it("shows the pending state and disables saving", async () => {
    let resolveMutation: (() => void) | undefined;
    mutationState.mutateAsync.mockImplementation(
      () =>
        new Promise<void>((resolve) => {
          resolveMutation = resolve;
        }),
    );
    const user = userEvent.setup();
    renderDialog();

    await user.click(
      screen.getByRole("button", { name: messages.UpdateTrip.update }),
    );

    const pendingButton = await screen.findByRole("button", {
      name: messages.UpdateTrip.updating,
    });
    expect(pendingButton).toBeDisabled();
    await act(async () => resolveMutation?.());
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
    expect(screen.getByRole("textbox")).toHaveValue("Summer holiday");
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

    await waitFor(() => {
      expect(mutationState.mutateAsync).toHaveBeenCalledWith({
        id: 42,
        name: "",
        from: "2025-06-01",
        to: "2025-06-08",
      });
    });
  });

  it("does not render when closed", () => {
    renderDialog(jest.fn(), false);

    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });
});
