import { Calendar } from "@/components/ui/calendar";
import { Input } from "@/components/ui/input";
import {
  formatDateOnly,
  formatDateTimeLocal,
  toUtcWallClockDate,
} from "@/lib/date";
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
  DatePickerFormProps & {
    defaultValue?: DateRange;
    defaultEndValue?: Date;
    endTimeInputId?: string;
    endTimeLabel?: string;
    startTimeInputId?: string;
    startTimeLabel?: string;
    withTime?: boolean;
  };

const RangeDatePicker = (props: RangeDatePickerProps) => {
  const {
    clearable,
    name,
    onClear,
    placeholder,
    defaultValue,
    defaultEndValue,
    endTimeInputId,
    endTimeLabel,
    startTimeInputId,
    startTimeLabel,
    withTime = false,
    ...calendarProps
  } = props;
  const t = useTranslations("DatePicker");
  const formatter = useFormatter();
  const initialSelected =
    props.selected ??
    defaultValue ??
    (defaultEndValue ? { from: defaultEndValue } : undefined);
  const initialEndValue = defaultEndValue ?? initialSelected?.to;
  const [endOnly, setEndOnly] = useState(
    !props.selected && Boolean(defaultEndValue),
  );
  const [internalSelected, setInternalSelected] = useState<
    DateRange | undefined
  >(initialSelected);
  const [startTime, setStartTime] = useState(() =>
    initialSelected?.from
      ? `${String(initialSelected.from.getHours()).padStart(2, "0")}:${String(initialSelected.from.getMinutes()).padStart(2, "0")}`
      : "00:00",
  );
  const [endTime, setEndTime] = useState(() =>
    initialEndValue
      ? `${String(initialEndValue.getHours()).padStart(2, "0")}:${String(initialEndValue.getMinutes()).padStart(2, "0")}`
      : "00:00",
  );
  const selected = Object.hasOwn(props, "selected")
    ? props.selected
    : internalSelected;
  const handleSelect: OnSelectHandler<DateRange | undefined> = (
    selection,
    ...args
  ) => {
    setInternalSelected(selection);
    setEndOnly(false);
    if (props.required) {
      if (selection) props.onSelect?.(selection, ...args);
    } else {
      props.onSelect?.(selection, ...args);
    }
  };
  const withSelectedTime = (date: Date, time: string) => {
    const dateTime = new Date(date);
    const [hours, minutes] = (time || "00:00").split(":").map(Number);
    dateTime.setHours(hours, minutes, 0, 0);
    return dateTime;
  };
  const startDateTime =
    selected?.from && withTime
      ? withSelectedTime(selected.from, startTime)
      : selected?.from;
  const endDateTime =
    selected?.to && withTime
      ? withSelectedTime(selected.to, endTime)
      : selected?.to;
  const endOnlyDateTime =
    selected?.from && withTime
      ? withSelectedTime(selected.from, endTime)
      : selected?.from;
  const formatLabel = (date: Date) =>
    formatter.dateTime(
      withTime ? toUtcWallClockDate(date) : date,
      withTime
        ? { dateStyle: "short", timeStyle: "short", timeZone: "UTC" }
        : undefined,
    );
  const labelStart = endOnly ? undefined : startDateTime;
  const labelEnd = endOnly ? endOnlyDateTime : endDateTime;
  const label = (() => {
    if (!withTime) {
      return selected?.from && selected.to
        ? `${formatLabel(selected.from)} - ${formatLabel(selected.to)}`
        : "";
    }

    if (labelStart && labelEnd) {
      return `${formatLabel(labelStart)} - ${formatLabel(labelEnd)}`;
    }

    return labelStart
      ? formatLabel(labelStart)
      : labelEnd
        ? formatLabel(labelEnd)
        : "";
  })();
  const formStartDate = endOnly ? undefined : startDateTime;
  const formEndDate = endOnly ? endOnlyDateTime : endDateTime;
  const formFields =
    name && selected ? (
      <>
        {formStartDate && (
          <input
            type="hidden"
            name={`${name}From`}
            value={
              withTime
                ? formatDateTimeLocal(formStartDate)
                : formatDateOnly(formStartDate)
            }
          />
        )}
        {formEndDate && (
          <input
            type="hidden"
            name={`${name}To`}
            value={
              withTime
                ? formatDateTimeLocal(formEndDate)
                : formatDateOnly(formEndDate)
            }
          />
        )}
      </>
    ) : null;

  return (
    <DatePickerPopover
      clearable={clearable}
      hasSelection={Boolean(selected)}
      label={label}
      onClear={() => {
        setInternalSelected(undefined);
        setEndOnly(false);
        setStartTime("00:00");
        setEndTime("00:00");
        onClear?.();
      }}
      placeholder={placeholder || t("pickADateRange")}
      clearLabel={t("clearSelection")}
      openCalendarLabel={t("openCalendar")}
      formFields={formFields}
    >
      <div>
        <Calendar
          {...calendarProps}
          mode="range"
          selected={selected}
          onSelect={handleSelect}
        />
        {withTime && (
          <div className="grid grid-cols-2 gap-3 px-3 pb-3">
            <Input
              id={startTimeInputId}
              type="time"
              aria-label={startTimeLabel || t("pickATime")}
              value={selected?.from && !endOnly ? startTime : ""}
              disabled={!selected?.from || endOnly}
              onChange={(event) => setStartTime(event.target.value)}
            />
            <Input
              id={endTimeInputId}
              type="time"
              aria-label={endTimeLabel || t("pickATime")}
              value={
                endOnly
                  ? selected?.from
                    ? endTime
                    : ""
                  : selected?.to
                    ? endTime
                    : ""
              }
              disabled={endOnly ? !selected?.from : !selected?.to}
              onChange={(event) => setEndTime(event.target.value)}
            />
          </div>
        )}
      </div>
    </DatePickerPopover>
  );
};

export default RangeDatePicker;
