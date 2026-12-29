import NewTripDialog from "@/components/pages/trips/new-trip-dialog/new-trip-dialog";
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
          Select dates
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
      mutateAsync: jest.fn().mockResolvedValue(undefined),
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

    await waitFor(() => {
      expect(mutationState.mutateAsync).toHaveBeenCalledWith({
        name: "Summer holiday",
        from: "2025-06-10",
        to: "2025-06-15",
      });
    });
  });

  it("shows the mutation error and preserves the submitted values", async () => {
    mutationState.mutateAsync.mockRejectedValue(
      new Error("Trip could not be created"),
    );
    const user = userEvent.setup();
    renderWithProviders(<NewTripDialog />, mockRouter);

    await user.click(screen.getByRole("button", { name: messages.NewTrip.open }));
    const nameInput = screen.getByRole("textbox");
    await user.type(nameInput, "Summer holiday");
    await user.click(screen.getByRole("button", { name: "Select dates" }));
    const selectedDates = screen.getByTestId("selected-dates").textContent;
    await user.click(
      screen.getByRole("button", { name: messages.NewTrip.create }),
    );

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Trip could not be created",
    );
    expect(screen.getByRole("textbox")).toHaveValue("Summer holiday");
    expect(screen.getByTestId("selected-dates")).toHaveTextContent(
      selectedDates ?? "",
    );
  });

  it("shows the pending state and disables creation", async () => {
    let resolveMutation: (() => void) | undefined;
    mutationState.mutateAsync.mockImplementation(
      () =>
        new Promise<void>((resolve) => {
          resolveMutation = resolve;
        }),
    );
    const user = userEvent.setup();
    renderWithProviders(<NewTripDialog />, mockRouter);

    await user.click(screen.getByRole("button", { name: messages.NewTrip.open }));
    await user.click(
      screen.getByRole("button", { name: messages.NewTrip.create }),
    );

    const pendingButton = await screen.findByRole("button", {
      name: messages.NewTrip.creating,
    });
    expect(pendingButton).toBeDisabled();
    await act(async () => resolveMutation?.());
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

  it("submits an empty name for backend validation", async () => {
    const user = userEvent.setup();
    renderWithProviders(<NewTripDialog />, mockRouter);

    await user.click(screen.getByRole("button", { name: messages.NewTrip.open }));
    await user.click(
      screen.getByRole("button", { name: messages.NewTrip.create }),
    );

    await waitFor(() => {
      expect(mutationState.mutateAsync).toHaveBeenCalledWith(
        expect.objectContaining({ name: "" }),
      );
    });
  });
});
