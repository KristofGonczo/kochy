import { Calendar } from "@/components/ui/calendar";
import { formatDateOnly } from "@/lib/date";
import { useFormatter, useTranslations } from "next-intl";
import { useState } from "react";
import type { DayPickerProps, OnSelectHandler } from "react-day-picker";
import DatePickerPopover, {
  type DatePickerFormProps,
} from "./date-picker-popover";

export type MultipleDatePickerProps = Extract<
  DayPickerProps,
  { mode: "multiple" }
> &
  DatePickerFormProps;

const MultipleDatePicker = (props: MultipleDatePickerProps) => {
  const { clearable, name, onClear, placeholder, ...calendarProps } = props;
  const t = useTranslations("DatePicker");
  const formatter = useFormatter();
  const [internalSelected, setInternalSelected] = useState<Date[] | undefined>(
    props.selected,
  );
  const selected = Object.hasOwn(props, "selected")
    ? props.selected
    : internalSelected;
  const handleSelect: OnSelectHandler<Date[] | undefined> = (
    selection,
    ...args
  ) => {
    setInternalSelected(selection);
    if (props.required) {
      if (selection) props.onSelect?.(selection, ...args);
    } else {
      props.onSelect?.(selection, ...args);
    }
  };
  const formFields =
    name && Array.isArray(selected)
      ? selected.map((date) => (
          <input
            key={date.getTime()}
            type="hidden"
            name={name}
            value={formatDateOnly(date)}
          />
        ))
      : null;
  const label =
    selected?.[0] !== undefined ? formatter.dateTime(selected[0]) : "";

  return (
    <DatePickerPopover
      clearable={clearable}
      hasSelection={Boolean(selected)}
      label={label}
      onClear={() => {
        setInternalSelected(undefined);
        onClear?.();
      }}
      placeholder={placeholder || t("pickDates")}
      clearLabel={t("clearSelection")}
      openCalendarLabel={t("openCalendar")}
      formFields={formFields}
    >
      <Calendar
        {...calendarProps}
        mode="multiple"
        selected={selected}
        onSelect={handleSelect}
      />
    </DatePickerPopover>
  );
};

export default MultipleDatePicker;
