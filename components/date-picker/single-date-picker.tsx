import { Calendar } from "@/components/ui/calendar";
import { formatDateOnly } from "@/lib/date";
import { useFormatter, useTranslations } from "next-intl";
import { useState } from "react";
import type { DayPickerProps, OnSelectHandler } from "react-day-picker";
import DatePickerPopover, {
  type DatePickerFormProps,
} from "./date-picker-popover";

export type SingleDatePickerProps = Extract<
  DayPickerProps,
  { mode: "single" }
> &
  DatePickerFormProps & {
    defaultValue?: Date;
  };

const SingleDatePicker = (props: SingleDatePickerProps) => {
  const { name, onClear, placeholder, defaultValue, ...calendarProps } = props;
  const t = useTranslations("DatePicker");
  const formatter = useFormatter();
  const [internalSelected, setInternalSelected] = useState<Date | undefined>(
    props.selected ?? defaultValue,
  );
  const selected = Object.hasOwn(props, "selected")
    ? props.selected
    : internalSelected;
  const handleSelect: OnSelectHandler<Date | undefined> = (
    selection,
    ...args
  ) => {
    setInternalSelected(selection);
    if (selection) props.onSelect?.(selection, ...args);
  };
  const formFields =
    name && selected ? (
      <input type="hidden" name={name} value={formatDateOnly(selected)} />
    ) : null;

  return (
    <DatePickerPopover
      hasSelection={Boolean(selected)}
      label={selected ? formatter.dateTime(selected) : ""}
      onClear={() => {
        setInternalSelected(undefined);
        onClear?.();
      }}
      placeholder={placeholder || t("pickADate")}
      clearLabel={t("clearSelection")}
      openCalendarLabel={t("openCalendar")}
      formFields={formFields}
    >
      <Calendar
        {...calendarProps}
        mode="single"
        selected={selected}
        onSelect={handleSelect}
      />
    </DatePickerPopover>
  );
};

export default SingleDatePicker;
