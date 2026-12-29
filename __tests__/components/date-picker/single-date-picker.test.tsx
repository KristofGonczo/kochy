import { fireEvent, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { NextIntlClientProvider } from "next-intl";
import type { ReactNode } from "react";
import SingleDatePicker from "@/components/date-picker/single-date-picker";
import messages from "@/messages/en.json";
import { renderWithProviders } from "@/jest.setup";

function renderSingleDatePicker(element: ReactNode) {
  return renderWithProviders(
    <NextIntlClientProvider locale="en" messages={messages} timeZone="UTC">
      {element}
    </NextIntlClientProvider>,
  );
}

function getFormData() {
  const form = screen.getByRole("form", { name: "Trip" }) as HTMLFormElement;
  return new FormData(form);
}

describe("SingleDatePicker", () => {
  it("renders a controlled date in the label and hidden form field", () => {
    renderSingleDatePicker(
      <form aria-label="Trip">
        <SingleDatePicker
          name="date"
          selected={new Date(2024, 0, 15, 12)}
          defaultMonth={new Date(2024, 0, 1)}
        />
      </form>,
    );

    expect(screen.getByRole("textbox", { name: "Pick a date" })).toHaveValue(
      "1/15/2024",
    );
    expect(getFormData().get("date")).toBe("2024-01-15");
  });

  it("updates an uncontrolled selection and reports it to onSelect", async () => {
    const user = userEvent.setup();
    const onSelect = jest.fn();
    renderSingleDatePicker(
      <form aria-label="Trip">
        <SingleDatePicker
          name="date"
          defaultMonth={new Date(2024, 0, 1)}
          onSelect={onSelect}
        />
      </form>,
    );

    await user.click(screen.getByRole("button", { name: "Open calendar" }));
    fireEvent.click(
      screen.getByRole("button", { name: /January 15th, 2024/ }),
    );

    expect(onSelect).toHaveBeenCalledTimes(1);
    expect(onSelect.mock.calls[0][0]).toEqual(new Date(2024, 0, 15));
    expect(getFormData().get("date")).toBe("2024-01-15");
  });

  it("keeps a controlled selection unchanged after a calendar selection", async () => {
    const user = userEvent.setup();
    const onSelect = jest.fn();
    renderSingleDatePicker(
      <form aria-label="Trip">
        <SingleDatePicker
          name="date"
          selected={new Date(2024, 0, 15, 12)}
          defaultMonth={new Date(2024, 0, 1)}
          onSelect={onSelect}
        />
      </form>,
    );

    await user.click(screen.getByRole("button", { name: "Open calendar" }));
    fireEvent.click(
      screen.getByRole("button", { name: /January 20th, 2024/ }),
    );

    expect(onSelect).toHaveBeenCalledTimes(1);
    expect(getFormData().get("date")).toBe("2024-01-15");
  });

  it("stores and edits a local time for a selected date", async () => {
    const user = userEvent.setup();
    renderSingleDatePicker(
      <form aria-label="Trip">
        <SingleDatePicker
          name="date"
          withTime
          timeInputId="appointment-time"
          timeLabel="Appointment time"
          defaultValue={new Date(2024, 0, 15, 9, 30)}
          defaultMonth={new Date(2024, 0, 1)}
        />
      </form>,
    );

    expect(getFormData().get("date")).toBe("2024-01-15T09:30");
    await user.click(screen.getByRole("button", { name: "Open calendar" }));
    expect(screen.getByLabelText("Appointment time")).toHaveValue("09:30");
    expect(
      screen
        .getByRole("textbox", { name: "Pick a date" })
        .getAttribute("value"),
    ).toContain("9:30 AM");

    fireEvent.change(screen.getByLabelText("Appointment time"), {
      target: { value: "11:45" },
    });

    expect(getFormData().get("date")).toBe("2024-01-15T11:45");
  });

  it("disables and empties the time input without a selection", async () => {
    const user = userEvent.setup();
    renderSingleDatePicker(
      <SingleDatePicker
        withTime
        timeLabel="Appointment time"
        defaultMonth={new Date(2024, 0, 1)}
      />,
    );

    await user.click(screen.getByRole("button", { name: "Open calendar" }));
    expect(screen.getByLabelText("Appointment time")).toBeDisabled();
    expect(screen.getByLabelText("Appointment time")).toHaveValue("");

    fireEvent.click(
      screen.getByRole("button", { name: /January 15th, 2024/ }),
    );

    expect(screen.getByLabelText("Appointment time")).toBeEnabled();
  });

  it("clears an uncontrolled date and time selection and calls onClear", async () => {
    const user = userEvent.setup();
    const onClear = jest.fn();
    renderSingleDatePicker(
      <form aria-label="Trip">
        <SingleDatePicker
          name="date"
          withTime
          defaultValue={new Date(2024, 0, 15, 9, 30)}
          onClear={onClear}
        />
      </form>,
    );

    await user.click(screen.getByRole("button", { name: "Clear selection" }));

    expect(onClear).toHaveBeenCalledTimes(1);
    expect(getFormData().has("date")).toBe(false);
    expect(screen.getByRole("textbox", { name: "Pick a date" })).toHaveValue(
      "",
    );
    await user.click(screen.getByRole("button", { name: "Open calendar" }));
    expect(screen.getByLabelText("Pick a time")).toBeDisabled();
  });
});
