import { fireEvent, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { NextIntlClientProvider } from "next-intl";
import type { ReactNode } from "react";
import { renderWithProviders } from "@/jest.setup";
import RangeDatePicker from "@/components/date-picker/range-date-picker";
import messages from "@/messages/en.json";

function renderRangeDatePicker(element: ReactNode) {
  return renderWithProviders(
    <NextIntlClientProvider
      locale="en"
      messages={messages}
      timeZone={Intl.DateTimeFormat().resolvedOptions().timeZone}
    >
      {element}
    </NextIntlClientProvider>,
  );
}

function getFormData() {
  const form = screen.getByRole("form", { name: "Trip" }) as HTMLFormElement;
  return new FormData(form);
}

describe("RangeDatePicker", () => {
  it("renders a selected range in its label and hidden form fields", () => {
    renderRangeDatePicker(
      <form aria-label="Trip">
        <RangeDatePicker
          name="trip"
          selected={{
            from: new Date(2024, 0, 15, 12),
            to: new Date(2024, 0, 20, 12),
          }}
        />
      </form>,
    );

    expect(
      screen.getByRole("textbox", { name: "Pick a date range" }),
    ).toHaveValue("1/15/2024 - 1/20/2024");
    expect(getFormData().get("tripFrom")).toBe("2024-01-15");
    expect(getFormData().get("tripTo")).toBe("2024-01-20");
  });

  it("updates an uncontrolled range and reports selections", async () => {
    const user = userEvent.setup();
    const onSelect = jest.fn();
    renderRangeDatePicker(
      <form aria-label="Trip">
        <RangeDatePicker
          name="trip"
          defaultMonth={new Date(2024, 0, 1)}
          onSelect={onSelect}
        />
      </form>,
    );

    await user.click(screen.getByRole("button", { name: "Open calendar" }));
    fireEvent.click(screen.getByRole("button", { name: /January 15th, 2024/ }));
    fireEvent.click(screen.getByRole("button", { name: /January 20th, 2024/ }));

    expect(onSelect).toHaveBeenCalledTimes(2);
    expect(getFormData().get("tripFrom")).toBe("2024-01-15");
    expect(getFormData().get("tripTo")).toBe("2024-01-20");
    expect(
      screen.getByRole("textbox", { name: "Pick a date range" }),
    ).toHaveValue("1/15/2024 - 1/20/2024");
  });

  it("supports an end-only default with an editable end time", async () => {
    const user = userEvent.setup();
    renderRangeDatePicker(
      <form aria-label="Trip">
        <RangeDatePicker
          name="trip"
          defaultEndValue={new Date(2024, 0, 20, 15, 45)}
          defaultMonth={new Date(2024, 0, 1)}
          withTime
          startTimeLabel="Start time"
          endTimeLabel="End time"
        />
      </form>,
    );

    expect(getFormData().get("tripFrom")).toBeNull();
    expect(getFormData().get("tripTo")).toBe("2024-01-20T15:45");

    await user.click(screen.getByRole("button", { name: "Open calendar" }));

    expect(screen.getByLabelText("Start time")).toBeDisabled();
    expect(screen.getByLabelText("End time")).toBeEnabled();
    expect(screen.getByLabelText("End time")).toHaveValue("15:45");

    fireEvent.change(screen.getByLabelText("End time"), {
      target: { value: "18:30" },
    });

    expect(getFormData().get("tripTo")).toBe("2024-01-20T18:30");
  });

  it("clears both endpoints, resets times, and calls onClear", async () => {
    const user = userEvent.setup();
    const onClear = jest.fn();
    renderRangeDatePicker(
      <form aria-label="Trip">
        <RangeDatePicker
          name="trip"
          defaultValue={{
            from: new Date(2024, 0, 15, 9, 30),
            to: new Date(2024, 0, 20, 12, 45),
          }}
          defaultMonth={new Date(2024, 0, 1)}
          withTime
          onClear={onClear}
        />
      </form>,
    );

    await user.click(screen.getByRole("button", { name: "Clear selection" }));

    expect(onClear).toHaveBeenCalledTimes(1);
    expect(getFormData().get("tripFrom")).toBeNull();
    expect(getFormData().get("tripTo")).toBeNull();
    expect(
      screen.getByRole("textbox", { name: "Pick a date range" }),
    ).toHaveValue("");
  });
});
