import { fireEvent, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { ReactNode } from "react";
import { NextIntlClientProvider } from "next-intl";
import { renderWithProviders } from "@/jest.setup";
import DatePicker from "@/components/date-picker/date-picker";
import messages from "@/messages/en.json";

function DatePickerTestProvider({ children }: { children: ReactNode }) {
  return (
    <NextIntlClientProvider
      locale="en"
      messages={messages}
      timeZone="UTC"
    >
      {children}
    </NextIntlClientProvider>
  );
}

function renderDatePicker(element: ReactNode) {
  return renderWithProviders(
    <DatePickerTestProvider>{element}</DatePickerTestProvider>,
  );
}

describe("DatePicker", () => {
  it("renders the translated default placeholder when no date is selected", () => {
    renderDatePicker(<DatePicker mode="single" />);

    const trigger = screen.getByRole("button", { name: "Pick a date" });
    expect(trigger).toHaveAttribute("data-empty", "true");
  });

  it("renders a custom placeholder", () => {
    renderDatePicker(
      <DatePicker mode="single" placeholder="Choose a day" />,
    );

    expect(
      screen.getByRole("button", { name: "Choose a day" }),
    ).toHaveAttribute("data-empty", "true");
  });

  it("renders the selected date for single selection", () => {
    renderDatePicker(
      <DatePicker mode="single" selected={new Date(Date.UTC(2024, 0, 15))} />,
    );

    const trigger = screen.getByRole("button", { name: "1/15/2024" });
    expect(trigger).toHaveAttribute("data-empty", "false");
  });

  it("renders the first selected date for multiple selection", () => {
    renderDatePicker(
      <DatePicker
        mode="multiple"
        selected={[
          new Date(Date.UTC(2024, 0, 15)),
          new Date(Date.UTC(2024, 0, 20)),
        ]}
      />,
    );

    expect(
      screen.getByRole("button", { name: "1/15/2024" }),
    ).toHaveAttribute("data-empty", "false");
  });

  it("renders a range only after both dates have been selected", () => {
    const from = new Date(Date.UTC(2024, 0, 15));
    const to = new Date(Date.UTC(2024, 0, 20));
    const { rerender } = renderDatePicker(
      <DatePicker mode="range" selected={{ from }} />,
    );

    expect(screen.getByRole("button", { name: "Pick a date" })).toHaveAttribute(
      "data-empty",
      "false",
    );

    rerender(
      <DatePickerTestProvider>
        <DatePicker mode="range" selected={{ from, to }} />
      </DatePickerTestProvider>,
    );

    expect(
      screen.getByRole("button", { name: "1/15/2024 - 1/20/2024" }),
    ).toBeInTheDocument();
  });

  it("opens the calendar and reports a selected day", async () => {
    const user = userEvent.setup();
    const onSelect = jest.fn();
    renderDatePicker(
      <DatePicker
        mode="single"
        defaultMonth={new Date(2024, 0, 1)}
        onSelect={onSelect}
      />,
    );

    await user.click(screen.getByRole("button", { name: "Pick a date" }));
    expect(screen.getByRole("grid")).toBeInTheDocument();

    fireEvent.click(
      screen.getByRole("button", { name: /January 15th, 2024/ }),
    );

    expect(onSelect).toHaveBeenCalledWith(
      new Date(2024, 0, 15),
      expect.any(Date),
      expect.any(Object),
      expect.any(Object),
    );
  });
});
