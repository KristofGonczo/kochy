import { Calendar } from "@/components/ui/calendar";
import { Input } from "@/components/ui/input";
import {
  formatDateOnly,
  formatDateTimeLocal,
  toUtcWallClockDate,
} from "@/lib/date";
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
    timeInputId?: string;
    timeLabel?: string;
    withTime?: boolean;
  };

const SingleDatePicker = (props: SingleDatePickerProps) => {
  const {
    clearable,
    name,
    onClear,
    placeholder,
    defaultValue,
    timeInputId,
    timeLabel,
    withTime = false,
    ...calendarProps
  } = props;
  const t = useTranslations("DatePicker");
  const formatter = useFormatter();
  const initialValue = props.selected ?? defaultValue;
  const [internalSelected, setInternalSelected] = useState<Date | undefined>(
    initialValue,
  );
  const [time, setTime] = useState(() =>
    initialValue
      ? `${String(initialValue.getHours()).padStart(2, "0")}:${String(initialValue.getMinutes()).padStart(2, "0")}`
      : "00:00",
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
  const selectedDateTime =
    selected && withTime
      ? (() => {
          const dateTime = new Date(selected);
          const [hours, minutes] = time.split(":").map(Number);
          dateTime.setHours(hours, minutes, 0, 0);
          return dateTime;
        })()
      : selected;
  const formFields =
    name && selectedDateTime ? (
      <input
        type="hidden"
        name={name}
        value={
          withTime
            ? formatDateTimeLocal(selectedDateTime)
            : formatDateOnly(selectedDateTime)
        }
      />
    ) : null;

  return (
    <DatePickerPopover
      clearable={clearable}
      hasSelection={Boolean(selectedDateTime)}
      label={
        selectedDateTime
          ? formatter.dateTime(
              withTime
                ? toUtcWallClockDate(selectedDateTime)
                : selectedDateTime,
              withTime
                ? {
                    dateStyle: "short",
                    timeStyle: "short",
                    timeZone: "UTC",
                  }
                : undefined,
            )
          : ""
      }
      onClear={() => {
        setInternalSelected(undefined);
        onClear?.();
      }}
      placeholder={placeholder || t("pickADate")}
      clearLabel={t("clearSelection")}
      openCalendarLabel={t("openCalendar")}
      formFields={formFields}
    >
      <div>
        <Calendar
          {...calendarProps}
          mode="single"
          selected={selected}
          onSelect={handleSelect}
        />
        {withTime && (
          <div className="px-3 pb-3">
            <Input
              id={timeInputId}
              type="time"
              aria-label={timeLabel || t("pickATime")}
              value={selectedDateTime ? time : ""}
              disabled={!selected}
              onChange={(event) => setTime(event.target.value)}
            />
          </div>
        )}
      </div>
    </DatePickerPopover>
  );
};

export default SingleDatePicker;
