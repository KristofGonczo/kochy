import TripForm, {
  type TripFormValues,
} from "@/components/pages/trips/trip-form/trip-form";
import { renderWithProviders } from "@/jest.setup";
import { fireEvent, screen } from "@testing-library/react";

jest.mock("@/components/date-picker/date-picker", () => ({
  __esModule: true,
  default: (props: { clearable?: boolean }) => (
    <div data-testid="date-picker" data-clearable={String(props.clearable)} />
  ),
}));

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
  const onFormValuesChange = jest.fn<void, [TripFormValues]>();

  renderWithProviders(
    <TripForm
      formValues={formValues}
      onFormValuesChange={onFormValuesChange}
      onSubmit={onSubmit}
      nameLabel="Name"
      dateRangeLabel="Date"
    >
      <button type="submit">Submit</button>
    </TripForm>,
  );

  return { onSubmit, onFormValuesChange };
}

describe("TripForm", () => {
  it("disables clearing on the date picker", () => {
    renderForm();

    expect(screen.getByTestId("date-picker")).toHaveAttribute(
      "data-clearable",
      "false",
    );
  });

  it("passes values to the parent without frontend validation", () => {
    const values = {
      name: "   ",
      from: endDate,
      to: startDate,
    };
    const { onSubmit } = renderForm(values);

    fireEvent.click(screen.getByRole("button", { name: "Submit" }));

    expect(onSubmit).toHaveBeenCalledWith(values);
  });
});
