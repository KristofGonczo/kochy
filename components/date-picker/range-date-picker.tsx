import { Calendar } from "@/components/ui/calendar";
import { formatDateOnly } from "@/lib/date";
import { useFormatter, useTranslations } from "next-intl";
import { useState } from "react";
import type {
  DateRange,
  DayPickerProps,
  OnSelectHandler,
} from "react-day-picker";
import DatePickerPopover, {
  type DatePickerFormProps,
} from "./date-picker-popover";

export type RangeDatePickerProps = Extract<DayPickerProps, { mode: "range" }> &
  DatePickerFormProps;

const RangeDatePicker = (props: RangeDatePickerProps) => {
  const { name, onClear, placeholder, ...calendarProps } = props;
  const t = useTranslations("DatePicker");
  const formatter = useFormatter();
  const [internalSelected, setInternalSelected] = useState<
    DateRange | undefined
  >(props.selected);
  const selected = Object.hasOwn(props, "selected")
    ? props.selected
    : internalSelected;
  const handleSelect: OnSelectHandler<DateRange | undefined> = (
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
    name && selected ? (
      <>
        {selected.from && (
          <input
            type="hidden"
            name={`${name}From`}
            value={formatDateOnly(selected.from)}
          />
        )}
        {selected.to && (
          <input
            type="hidden"
            name={`${name}To`}
            value={formatDateOnly(selected.to)}
          />
        )}
      </>
    ) : null;
  const label =
    selected?.from && selected.to
      ? `${formatter.dateTime(selected.from)} - ${formatter.dateTime(selected.to)}`
      : "";

  return (
    <DatePickerPopover
      hasSelection={Boolean(selected)}
      label={label}
      onClear={() => {
        setInternalSelected(undefined);
        onClear?.();
      }}
      placeholder={placeholder || t("pickADateRange")}
      clearLabel={t("clearSelection")}
      openCalendarLabel={t("openCalendar")}
      formFields={formFields}
    >
      <Calendar
        {...calendarProps}
        mode="range"
        selected={selected}
        onSelect={handleSelect}
      />
    </DatePickerPopover>
  );
};

export default RangeDatePicker;
