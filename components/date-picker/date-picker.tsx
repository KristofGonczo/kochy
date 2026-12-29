import MultipleDatePicker, {
  type MultipleDatePickerProps,
} from "./multiple-date-picker";
import RangeDatePicker, {
  type RangeDatePickerProps,
} from "./range-date-picker";
import SingleDatePicker, {
  type SingleDatePickerProps,
} from "./single-date-picker";

export type DatePickerProps =
  | SingleDatePickerProps
  | RangeDatePickerProps
  | MultipleDatePickerProps;

const DatePicker = (props: DatePickerProps) => {
  switch (props.mode) {
    case "range":
      return <RangeDatePicker {...props} />;
    case "multiple":
      return <MultipleDatePicker {...props} />;
    default:
      return <SingleDatePicker {...props} />;
  }
};

export default DatePicker;
