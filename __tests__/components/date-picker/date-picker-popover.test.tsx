import { fireEvent, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { renderWithProviders } from "@/jest.setup";
import DatePickerPopover from "@/components/date-picker/date-picker-popover";

describe("DatePickerPopover", () => {
  it("renders a read-only labeled input and an empty calendar trigger", () => {
    renderWithProviders(
      <DatePickerPopover
        clearLabel="Clear selection"
        formFields={<input type="hidden" name="date" value="" />}
        hasSelection={false}
        label=""
        onClear={jest.fn()}
        placeholder="Choose a date"
        openCalendarLabel="Open calendar"
      >
        <div>Calendar contents</div>
      </DatePickerPopover>,
    );

    expect(
      screen.getByRole("textbox", { name: "Choose a date" }),
    ).toHaveAttribute("placeholder", "Choose a date");
    expect(
      screen.getByRole("textbox", { name: "Choose a date" }),
    ).toHaveAttribute("readonly");
    expect(screen.getByRole("button", { name: "Open calendar" })).toHaveAttribute(
      "data-empty",
      "true",
    );
    expect(
      screen.queryByRole("button", { name: "Clear selection" }),
    ).not.toBeInTheDocument();
  });

  it("opens the calendar and closes it with Escape", async () => {
    const user = userEvent.setup();
    renderWithProviders(
      <DatePickerPopover
        clearLabel="Clear selection"
        formFields={null}
        hasSelection={false}
        label=""
        onClear={jest.fn()}
        placeholder="Choose a date"
        openCalendarLabel="Open calendar"
      >
        <div>Calendar contents</div>
      </DatePickerPopover>,
    );

    await user.click(screen.getByRole("button", { name: "Open calendar" }));
    expect(screen.getByText("Calendar contents")).toBeVisible();

    fireEvent.keyDown(screen.getByText("Calendar contents"), {
      key: "Escape",
    });

    expect(screen.queryByText("Calendar contents")).not.toBeInTheDocument();
  });

  it("calls onClear when a selected date can be cleared", async () => {
    const user = userEvent.setup();
    const onClear = jest.fn();
    renderWithProviders(
      <DatePickerPopover
        clearLabel="Clear selection"
        formFields={null}
        hasSelection
        label="1/15/2024"
        onClear={onClear}
        placeholder="Choose a date"
        openCalendarLabel="Open calendar"
      >
        <div>Calendar contents</div>
      </DatePickerPopover>,
    );

    expect(screen.getByRole("textbox", { name: "Choose a date" })).toHaveValue(
      "1/15/2024",
    );
    expect(screen.getByRole("button", { name: "Open calendar" })).toHaveAttribute(
      "data-empty",
      "false",
    );
    await user.click(screen.getByRole("button", { name: "Clear selection" }));

    expect(onClear).toHaveBeenCalledTimes(1);
  });

  it("does not render a clear button when clearing is disabled", () => {
    renderWithProviders(
      <DatePickerPopover
        clearable={false}
        clearLabel="Clear selection"
        formFields={null}
        hasSelection
        label="1/15/2024"
        onClear={jest.fn()}
        placeholder="Choose a date"
        openCalendarLabel="Open calendar"
      >
        <div>Calendar contents</div>
      </DatePickerPopover>,
    );

    expect(
      screen.queryByRole("button", { name: "Clear selection" }),
    ).not.toBeInTheDocument();
  });
});
