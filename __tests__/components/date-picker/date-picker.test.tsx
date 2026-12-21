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

function getFormData() {
  const form = screen.getByRole("form", { name: "Trip" }) as HTMLFormElement;
  return new FormData(form);
}

describe("DatePicker", () => {
  it("renders the translated default placeholder when no date is selected", () => {
    renderDatePicker(<DatePicker />);

    const trigger = screen.getByRole("button", { name: "Pick a date" });
    expect(trigger).toHaveAttribute("data-empty", "true");
  });

  it("renders a mode-specific placeholder for a date range", () => {
    renderDatePicker(<DatePicker mode="range" />);

    expect(
      screen.getByRole("button", { name: "Pick a date range" }),
    ).toHaveAttribute("data-empty", "true");
  });

  it("renders a mode-specific placeholder for multiple dates", () => {
    renderDatePicker(<DatePicker mode="multiple" />);

    expect(
      screen.getByRole("button", { name: "Pick dates" }),
    ).toHaveAttribute("data-empty", "true");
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
      <form aria-label="Trip">
        <DatePicker
          mode="single"
          name="date"
          selected={new Date(2024, 0, 15, 12)}
        />
      </form>,
    );

    const trigger = screen.getByRole("button", { name: "1/15/2024" });
    expect(trigger).toHaveAttribute("data-empty", "false");
    expect(getFormData().get("date")).toBe("2024-01-15");
  });

  it("allows changing a single date initialized with a default value", async () => {
    const user = userEvent.setup();
    renderDatePicker(
      <form aria-label="Trip">
        <DatePicker
          name="date"
          defaultValue={new Date(2024, 0, 15, 12)}
          defaultMonth={new Date(2024, 0, 1)}
        />
      </form>,
    );

    expect(
      screen.getByRole("button", { name: "1/15/2024" }),
    ).toHaveAttribute("data-empty", "false");

    await user.click(screen.getByRole("button", { name: "1/15/2024" }));
    fireEvent.click(
      screen.getByRole("button", { name: /January 20th, 2024/ }),
    );

    expect(
      screen.getByRole("button", { name: /\d+\/\d+\/2024/ }),
    ).toHaveAttribute("data-empty", "false");
    expect(getFormData().get("date")).toBe("2024-01-20");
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

    expect(
      screen.getByRole("button", { name: "Pick a date range" }),
    ).toHaveAttribute("data-empty", "false");

    rerender(
      <DatePickerTestProvider>
        <DatePicker mode="range" selected={{ from, to }} />
      </DatePickerTestProvider>,
    );

    expect(
      screen.getByRole("button", { name: "1/15/2024 - 1/20/2024" }),
    ).toBeInTheDocument();
  });

  it("defaults to single selection in a form and reports a selected day", async () => {
    const user = userEvent.setup();
    const onSelect = jest.fn();
    renderDatePicker(
      <form aria-label="Trip">
        <DatePicker
          name="date"
          defaultMonth={new Date(2024, 0, 1)}
          onSelect={onSelect}
        />
      </form>,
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
    expect(
      screen.getByRole("button", { name: /\d+\/\d+\/2024/ }),
    ).toHaveAttribute("data-empty", "false");
    expect(getFormData().get("date")).toBe("2024-01-15");
  });

  it("stores an uncontrolled date range internally", async () => {
    const user = userEvent.setup();
    renderDatePicker(
      <form aria-label="Trip">
        <DatePicker
          mode="range"
          name="trip"
          defaultMonth={new Date(2024, 0, 1)}
        />
      </form>,
    );

    await user.click(screen.getByRole("button", { name: "Pick a date range" }));
    fireEvent.click(
      screen.getByRole("button", { name: /January 15th, 2024/ }),
    );
    fireEvent.click(
      screen.getByRole("button", { name: /January 20th, 2024/ }),
    );

    expect(
      screen.getByRole("button", {
        name: /\d+\/\d+\/2024 - \d+\/\d+\/2024/,
      }),
    ).toHaveAttribute("data-empty", "false");
    expect(getFormData().get("tripFrom")).toBe("2024-01-15");
    expect(getFormData().get("tripTo")).toBe("2024-01-20");
  });

  it("stores uncontrolled multiple dates internally", async () => {
    const user = userEvent.setup();
    renderDatePicker(
      <form aria-label="Trip">
        <DatePicker
          mode="multiple"
          name="dates"
          defaultMonth={new Date(2024, 0, 1)}
        />
      </form>,
    );

    await user.click(screen.getByRole("button", { name: "Pick dates" }));
    fireEvent.click(
      screen.getByRole("button", { name: /January 15th, 2024/ }),
    );

    expect(
      screen.getByRole("button", { name: /\d+\/\d+\/2024/ }),
    ).toHaveAttribute("data-empty", "false");
    expect(getFormData().getAll("dates")).toEqual(["2024-01-15"]);
  });
});
