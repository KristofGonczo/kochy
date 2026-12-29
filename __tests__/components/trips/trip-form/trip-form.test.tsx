import TripForm, {
  type TripFormValues,
} from "@/components/pages/trips/trip-form/trip-form";
import { renderWithProviders } from "@/jest.setup";
import { fireEvent, screen } from "@testing-library/react";

jest.mock("@/components/date-picker/date-picker", () => {
  const formatDate = (date: Date | undefined) =>
    date
      ? `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`
      : "";

  return {
    __esModule: true,
    default: (props: {
      clearable?: boolean;
      defaultValue?: { from?: Date; to?: Date };
      name?: string;
    }) => (
      <>
        <div
          data-testid="date-picker"
          data-clearable={String(props.clearable)}
        />
        <input
          type="hidden"
          name={`${props.name}From`}
          value={formatDate(props.defaultValue?.from)}
          readOnly
        />
        <input
          type="hidden"
          name={`${props.name}To`}
          value={formatDate(props.defaultValue?.to)}
          readOnly
        />
      </>
    ),
  };
});

const startDate = new Date(2025, 5, 10);
const endDate = new Date(2025, 5, 15);

function renderForm(
  formValues: TripFormValues = {
    name: "Summer holiday",
    from: startDate,
    to: endDate,
  },
) {
  const onSubmit = jest.fn<void, [TripFormValues]>();

  renderWithProviders(
    <TripForm
      formKey={0}
      formValues={formValues}
      onSubmit={onSubmit}
      nameLabel="Name"
      dateRangeLabel="Date"
    >
      <button type="submit">Submit</button>
    </TripForm>,
  );

  return { onSubmit };
}

describe("TripForm", () => {
  it("disables clearing on the date picker", () => {
    renderForm();

    expect(screen.getByTestId("date-picker")).toHaveAttribute(
      "data-clearable",
      "false",
    );
  });

  it("reads values from the submitted fields without frontend validation", () => {
    const values = {
      name: "   ",
      from: endDate,
      to: startDate,
    };
    const { onSubmit } = renderForm(values);
    fireEvent.change(screen.getByRole("textbox"), {
      target: { value: "   " },
    });

    fireEvent.click(screen.getByRole("button", { name: "Submit" }));

    expect(onSubmit).toHaveBeenCalledWith(values);
  });
});
