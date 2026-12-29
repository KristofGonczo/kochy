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

const nonClearablePickers: [string, () => ReactNode][] = [
  [
    "single",
    () => (
      <DatePicker
        mode="single"
        selected={new Date(2024, 0, 15)}
        clearable={false}
      />
    ),
  ],
  [
    "range",
    () => (
      <DatePicker
        mode="range"
        selected={{
          from: new Date(2024, 0, 15),
          to: new Date(2024, 0, 20),
        }}
        clearable={false}
      />
    ),
  ],
  [
    "multiple",
    () => (
      <DatePicker
        mode="multiple"
        selected={[new Date(2024, 0, 15)]}
        clearable={false}
      />
    ),
  ],
];

describe("DatePicker", () => {
  it("renders the translated default placeholder when no date is selected", () => {
    renderDatePicker(<DatePicker mode="single" />);

    expect(screen.getByRole("textbox", { name: "Pick a date" })).toHaveAttribute(
      "placeholder",
      "Pick a date",
    );
    const trigger = screen.getByRole("button", { name: "Open calendar" });
    expect(trigger).toHaveAttribute("data-empty", "true");
  });

  it("renders a mode-specific placeholder for a date range", () => {
    renderDatePicker(<DatePicker mode="range" />);

    expect(screen.getByRole("textbox", { name: "Pick a date range" })).toHaveAttribute(
      "placeholder",
      "Pick a date range",
    );
    expect(screen.getByRole("button", { name: "Open calendar" })).toHaveAttribute(
      "data-empty",
      "true",
    );
  });

  it("renders a mode-specific placeholder for multiple dates", () => {
    renderDatePicker(<DatePicker mode="multiple" />);

    expect(screen.getByRole("textbox", { name: "Pick dates" })).toHaveAttribute(
      "placeholder",
      "Pick dates",
    );
  });

  it("renders a custom placeholder", () => {
    renderDatePicker(
      <DatePicker mode="single" placeholder="Choose a day" />,
    );

    expect(screen.getByRole("textbox", { name: "Choose a day" })).toHaveAttribute(
      "placeholder",
      "Choose a day",
    );
  });

  it.each(nonClearablePickers)(
    "hides the clear button for %s selection when clearable is false",
    (_mode, createPicker) => {
      renderDatePicker(createPicker());

      expect(
        screen.queryByRole("button", { name: "Clear selection" }),
      ).not.toBeInTheDocument();
    },
  );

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

    const trigger = screen.getByRole("button", { name: "Open calendar" });
    expect(trigger).toHaveAttribute("data-empty", "false");
    expect(screen.getByRole("textbox", { name: "Pick a date" })).toHaveValue(
      "1/15/2024",
    );
    expect(getFormData().get("date")).toBe("2024-01-15");
  });

  it("allows changing a single date initialized with a default value", async () => {
    const user = userEvent.setup();
    renderDatePicker(
      <form aria-label="Trip">
        <DatePicker
          mode="single"
          name="date"
          defaultValue={new Date(2024, 0, 15, 12)}
          defaultMonth={new Date(2024, 0, 1)}
        />
      </form>,
    );

    expect(screen.getByRole("button", { name: "Open calendar" })).toHaveAttribute(
      "data-empty",
      "false",
    );

    await user.click(screen.getByRole("button", { name: "Open calendar" }));
    fireEvent.click(
      screen.getByRole("button", { name: /January 20th, 2024/ }),
    );

    expect(
      screen.getByRole("textbox", { name: "Pick a date" }).getAttribute("value"),
    ).toMatch(/\d+\/\d+\/2024/);
    expect(getFormData().get("date")).toBe("2024-01-20");
  });

  it("stores a selected local date and time in the form", async () => {
    const user = userEvent.setup();
    renderDatePicker(
      <form aria-label="Trip">
        <DatePicker
          mode="single"
          name="startTime"
          withTime
          timeInputId="start-time"
          timeLabel="Start time"
          defaultValue={new Date(2024, 0, 15, 9, 30)}
          defaultMonth={new Date(2024, 0, 1)}
        />
      </form>,
    );

    expect(getFormData().get("startTime")).toBe("2024-01-15T09:30");
    expect(
      screen.getByRole("textbox", { name: "Pick a date" }).getAttribute("value"),
    ).toContain("9:30 AM");
    await user.click(screen.getByRole("button", { name: "Open calendar" }));
    fireEvent.change(screen.getByLabelText("Start time"), {
      target: { value: "11:45" },
    });
    fireEvent.click(
      screen.getByRole("button", { name: /January 20th, 2024/ }),
    );

    expect(getFormData().get("startTime")).toBe("2024-01-20T11:45");
  });

  it("stores a local datetime range and includes both times in its label", async () => {
    const user = userEvent.setup();
    renderDatePicker(
      <form aria-label="Trip">
        <DatePicker
          mode="range"
          name="time"
          withTime
          startTimeInputId="start-time"
          startTimeLabel="Start time"
          endTimeInputId="end-time"
          endTimeLabel="End time"
          defaultMonth={new Date(2024, 0, 1)}
        />
      </form>,
    );

    await user.click(screen.getByRole("button", { name: "Open calendar" }));
    fireEvent.click(screen.getByRole("button", { name: /January 15th, 2024/ }));
    fireEvent.click(screen.getByRole("button", { name: /January 20th, 2024/ }));
    fireEvent.change(screen.getByLabelText("Start time"), {
      target: { value: "09:30" },
    });
    fireEvent.change(screen.getByLabelText("End time"), {
      target: { value: "12:45" },
    });

    expect(getFormData().get("timeFrom")).toBe("2024-01-15T09:30");
    expect(getFormData().get("timeTo")).toBe("2024-01-20T12:45");
    const label = screen
      .getByRole("textbox", { name: "Pick a date range" })
      .getAttribute("value");
    expect(label).toContain("9:30 AM");
    expect(label).toContain("12:45 PM");
  });

  it("supports a start-only range and clears both range endpoints", async () => {
    const user = userEvent.setup();
    renderDatePicker(
      <form aria-label="Trip">
        <DatePicker
          mode="range"
          name="time"
          withTime
          defaultValue={{ from: new Date(2024, 0, 15, 9, 30) }}
          defaultMonth={new Date(2024, 0, 1)}
        />
      </form>,
    );

    expect(getFormData().get("timeFrom")).toBe("2024-01-15T09:30");
    expect(getFormData().get("timeTo")).toBeNull();
    expect(
      screen
        .getByRole("textbox", { name: "Pick a date range" })
        .getAttribute("value"),
    ).toContain("9:30 AM");

    await user.click(screen.getByRole("button", { name: "Clear selection" }));

    expect(getFormData().get("timeFrom")).toBeNull();
    expect(getFormData().get("timeTo")).toBeNull();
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

    expect(screen.getByRole("textbox", { name: "Pick dates" })).toHaveValue(
      "1/15/2024",
    );
  });

  it("renders a range only after both dates have been selected", () => {
    const from = new Date(Date.UTC(2024, 0, 15));
    const to = new Date(Date.UTC(2024, 0, 20));
    const { rerender } = renderDatePicker(
      <DatePicker mode="range" selected={{ from }} />,
    );

    expect(
      screen.getByRole("textbox", { name: "Pick a date range" }),
    ).toHaveValue("");

    rerender(
      <DatePickerTestProvider>
        <DatePicker mode="range" selected={{ from, to }} />
      </DatePickerTestProvider>,
    );

    expect(
      screen.getByRole("textbox", { name: "Pick a date range" }),
    ).toHaveValue("1/15/2024 - 1/20/2024");
  });

  it("defaults to single selection in a form and reports a selected day", async () => {
    const user = userEvent.setup();
    const onSelect = jest.fn();
    renderDatePicker(
      <form aria-label="Trip">
        <DatePicker
          mode="single"
          name="date"
          defaultMonth={new Date(2024, 0, 1)}
          onSelect={onSelect}
        />
      </form>,
    );

    await user.click(screen.getByRole("button", { name: "Open calendar" }));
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
      screen.getByRole("textbox", { name: "Pick a date" }).getAttribute("value"),
    ).toMatch(/\d+\/\d+\/2024/);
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

    await user.click(screen.getByRole("button", { name: "Open calendar" }));
    fireEvent.click(
      screen.getByRole("button", { name: /January 15th, 2024/ }),
    );
    fireEvent.click(
      screen.getByRole("button", { name: /January 20th, 2024/ }),
    );

    expect(
      screen
        .getByRole("textbox", { name: "Pick a date range" })
        .getAttribute("value"),
    ).toMatch(/\d+\/\d+\/2024 - \d+\/\d+\/2024/);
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

    await user.click(screen.getByRole("button", { name: "Open calendar" }));
    fireEvent.click(
      screen.getByRole("button", { name: /January 15th, 2024/ }),
    );

    expect(
      screen.getByRole("textbox", { name: "Pick dates" }).getAttribute("value"),
    ).toMatch(/\d+\/\d+\/2024/);
    expect(getFormData().getAll("dates")).toEqual(["2024-01-15"]);
  });

  it("clears an uncontrolled date selection from the input", async () => {
    const user = userEvent.setup();
    renderDatePicker(
      <form aria-label="Trip">
        <DatePicker
          mode="single"
          name="date"
          defaultValue={new Date(2024, 0, 15, 12)}
        />
      </form>,
    );

    await user.click(screen.getByRole("button", { name: "Clear selection" }));

    expect(screen.getByRole("textbox", { name: "Pick a date" })).toHaveValue(
      "",
    );
    expect(screen.getByRole("textbox", { name: "Pick a date" })).toHaveAttribute(
      "placeholder",
      "Pick a date",
    );
    expect(getFormData().has("date")).toBe(false);
  });
});
