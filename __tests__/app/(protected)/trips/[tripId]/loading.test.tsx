import Loading from "@/app/(protected)/trips/[tripId]/loading";
import { renderWithProviders } from "@/jest.setup";
import { screen } from "@testing-library/react";

describe("Trip details loading", () => {
  it("renders an accessible, centered trip loading spinner", () => {
    renderWithProviders(<Loading />);

    const spinner = screen.getByRole("status", { name: "Loading" });
    expect(spinner).toBeInTheDocument();
    expect(spinner).toHaveClass(
      "size-16",
      "m-auto",
      "text-primary",
      "animate-spin",
    );
  });
});
