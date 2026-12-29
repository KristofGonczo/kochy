import { fireEvent, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { NextIntlClientProvider } from "next-intl";
import type { ReactNode } from "react";
import { renderWithProviders } from "@/jest.setup";
import MultipleDatePicker from "@/components/date-picker/multiple-date-picker";
import messages from "@/messages/en.json";

function renderMultipleDatePicker(element: ReactNode) {
  return renderWithProviders(
    <NextIntlClientProvider
      locale="en"
      messages={messages}
      timeZone="UTC"
    >
      {element}
    </NextIntlClientProvider>,
  );
}

function getFormData() {
  const form = screen.getByRole("form", { name: "Trip" }) as HTMLFormElement;
  return new FormData(form);
}

describe("MultipleDatePicker", () => {
  it("renders selected dates in the label and as form fields", () => {
    renderMultipleDatePicker(
      <form aria-label="Trip">
        <MultipleDatePicker
          name="dates"
          selected={[
            new Date(2024, 0, 15, 12),
            new Date(2024, 0, 20, 12),
          ]}
        />
      </form>,
    );

    expect(screen.getByRole("textbox", { name: "Pick dates" })).toHaveValue(
      "1/15/2024",
    );
    expect(getFormData().getAll("dates")).toEqual([
      "2024-01-15",
      "2024-01-20",
    ]);
  });

  it("updates an uncontrolled selection and reports each selected date", async () => {
    const user = userEvent.setup();
    const onSelect = jest.fn();
    renderMultipleDatePicker(
      <form aria-label="Trip">
        <MultipleDatePicker
          name="dates"
          defaultMonth={new Date(2024, 0, 1)}
          onSelect={onSelect}
        />
      </form>,
    );

    await user.click(screen.getByRole("button", { name: "Open calendar" }));
    fireEvent.click(screen.getByRole("button", { name: /January 15th, 2024/ }));
    fireEvent.click(screen.getByRole("button", { name: /January 20th, 2024/ }));

    expect(onSelect).toHaveBeenCalledTimes(2);
    expect(getFormData().getAll("dates")).toEqual([
      "2024-01-15",
      "2024-01-20",
    ]);
    expect(
      screen
        .getByRole("textbox", { name: "Pick dates" })
        .getAttribute("value"),
    ).toMatch(/\d+\/\d+\/2024/);
  });

  it("keeps a controlled selection while notifying the parent of changes", async () => {
    const user = userEvent.setup();
    const selected = [new Date(2024, 0, 15, 12)];
    const onSelect = jest.fn();
    renderMultipleDatePicker(
      <form aria-label="Trip">
        <MultipleDatePicker
          name="dates"
          selected={selected}
          defaultMonth={new Date(2024, 0, 1)}
          onSelect={onSelect}
        />
      </form>,
    );

    await user.click(screen.getByRole("button", { name: "Open calendar" }));
    fireEvent.click(screen.getByRole("button", { name: /January 20th, 2024/ }));

    expect(onSelect).toHaveBeenCalledTimes(1);
    expect(getFormData().getAll("dates")).toEqual(["2024-01-15"]);
  });

  it("clears an uncontrolled selection and calls onClear", async () => {
    const user = userEvent.setup();
    const onClear = jest.fn();
    renderMultipleDatePicker(
      <form aria-label="Trip">
        <MultipleDatePicker
          name="dates"
          defaultMonth={new Date(2024, 0, 1)}
          onClear={onClear}
        />
      </form>,
    );

    await user.click(screen.getByRole("button", { name: "Open calendar" }));
    fireEvent.click(screen.getByRole("button", { name: /January 15th, 2024/ }));
    await user.click(screen.getByRole("button", { name: "Clear selection" }));

    expect(onClear).toHaveBeenCalledTimes(1);
    expect(getFormData().getAll("dates")).toEqual([]);
    expect(screen.getByRole("textbox", { name: "Pick dates" })).toHaveValue(
      "",
    );
  });
});
