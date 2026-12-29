import DatePicker from "@/components/date-picker/date-picker";
import { render, screen } from "@testing-library/react";

jest.mock("@/components/date-picker/single-date-picker", () => ({
  __esModule: true,
  default: () => <div data-testid="single-date-picker" />,
}));

jest.mock("@/components/date-picker/range-date-picker", () => ({
  __esModule: true,
  default: () => <div data-testid="range-date-picker" />,
}));

jest.mock("@/components/date-picker/multiple-date-picker", () => ({
  __esModule: true,
  default: () => <div data-testid="multiple-date-picker" />,
}));

describe("DatePicker mode routing", () => {
  it.each([
    ["single", "single-date-picker"],
    ["range", "range-date-picker"],
    ["multiple", "multiple-date-picker"],
  ] as const)("renders the %s picker for that mode", (mode, testId) => {
    render(<DatePicker mode={mode} />);

    expect(screen.getByTestId(testId)).toBeInTheDocument();
    expect(screen.getAllByTestId(/.+-date-picker/)).toHaveLength(1);
  });
});
