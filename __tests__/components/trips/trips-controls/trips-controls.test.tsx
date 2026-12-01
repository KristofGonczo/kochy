import TripsControls from "@/components/pages/trips/trips-controls/trips-controls";
import { renderWithProviders } from "@/jest.setup";
import messages from "@/messages/en.json";
import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { getTranslations } from "next-intl/server";

jest.mock(
  "@/components/pages/trips/new-trip-dialog/new-trip-dialog",
  () =>
    function MockNewTripDialog() {
      return (
        <button type="button" aria-label="Create trip">
          Create trip
        </button>
      );
    },
);

const getTranslationsMock = jest.mocked(getTranslations);

describe("TripsControls", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it("renders the translated search input and new trip action", async () => {
    const component = await TripsControls();
    renderWithProviders(component);

    expect(getTranslationsMock).toHaveBeenCalledWith("Trips");
    expect(
      screen.getByRole("textbox", {
        name: messages.Trips.searchPlaceholder,
      }),
    ).toHaveAttribute(
      "placeholder",
      messages.Trips.searchPlaceholder,
    );
    expect(
      screen.getByRole("button", { name: "Create trip" }),
    ).toBeInTheDocument();
  });

  it("allows text to be entered in the search input", async () => {
    const user = userEvent.setup();
    const component = await TripsControls();
    renderWithProviders(component);

    const searchInput = screen.getByRole("textbox", {
      name: messages.Trips.searchPlaceholder,
    });
    await user.type(searchInput, "Barcelona");

    expect(searchInput).toHaveValue("Barcelona");
  });

  it("focuses the search input when the search addon is clicked", async () => {
    const user = userEvent.setup();
    const component = await TripsControls();
    const { container } = renderWithProviders(component);

    const searchAddon = container.querySelector(
      '[data-slot="input-group-addon"]',
    );
    const searchInput = screen.getByRole("textbox", {
      name: messages.Trips.searchPlaceholder,
    });

    expect(searchAddon).not.toBeNull();
    await user.click(searchAddon as HTMLElement);

    expect(searchInput).toHaveFocus();
  });
});
