import { Button } from "@/components/ui/button";
import { Calendar } from "@/components/ui/calendar";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { formatDateOnly } from "@/lib/date";
import { Calendar as CalendarIcon } from "lucide-react";
import { useFormatter, useTranslations } from "next-intl";
import { useState } from "react";
import type {
  DateRange,
  DayPickerProps,
  OnSelectHandler,
} from "react-day-picker";

type DatePickerProps = Exclude<DayPickerProps, { mode?: undefined }> & {
  name?: string;
  placeholder?: string;
};
type DateSelection = DatePickerProps["selected"];

const DatePicker = (props: DatePickerProps) => {
  const name = props.name;
  const t = useTranslations("DatePicker");
  const formatter = useFormatter();

  const [open, setOpen] = useState(false);
  const [internalSelected, setInternalSelected] = useState<DateSelection>(
    props.selected,
  );
  const selected = Object.hasOwn(props, "selected")
    ? props.selected
    : internalSelected;

  const displayDateLabel = () => {
    if (props.mode === "multiple") {
      return Array.isArray(selected) && selected[0]
        ? formatter.dateTime(selected[0])
        : "";
    }
    if (props.mode === "range") {
      if (
        !selected ||
        selected instanceof Date ||
        Array.isArray(selected) ||
        !selected.from ||
        !selected.to
      ) {
        return "";
      }

      return `${formatter.dateTime(selected.from)} - ${formatter.dateTime(selected.to)}`;
    }
    return selected instanceof Date ? formatter.dateTime(selected) : "";
  };

  const formFields = (() => {
    if (!name) return null;
    if (props.mode === "single") {
      return selected instanceof Date ? (
        <input
          type="hidden"
          name={name}
          value={formatDateOnly(selected)}
        />
      ) : null;
    }
    if (props.mode === "multiple") {
      return Array.isArray(selected)
        ? selected.map((date) => (
            <input
              key={date.getTime()}
              type="hidden"
              name={name}
              value={formatDateOnly(date)}
            />
          ))
        : null;
    }
    if (
      !selected ||
      selected instanceof Date ||
      Array.isArray(selected)
    ) {
      return null;
    }

    return (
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
    );
  })();

  const calendar = (() => {
    if (props.mode === "single") {
      const calendarProps = { ...props };
      delete calendarProps.name;
      const selectedDate = Object.hasOwn(props, "selected")
        ? props.selected
        : internalSelected instanceof Date
          ? internalSelected
          : undefined;
      const handleSelect: OnSelectHandler<Date | undefined> = (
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

      return (
        <Calendar
          {...calendarProps}
          selected={selectedDate}
          onSelect={handleSelect}
        />
      );
    }

    if (props.mode === "multiple") {
      const calendarProps = { ...props };
      delete calendarProps.name;
      const selectedDates = Object.hasOwn(props, "selected")
        ? props.selected
        : Array.isArray(internalSelected)
          ? internalSelected
          : undefined;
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

      return (
        <Calendar
          {...calendarProps}
          selected={selectedDates}
          onSelect={handleSelect}
        />
      );
    }

    const calendarProps = { ...props };
    delete calendarProps.name;
    const selectedRange = Object.hasOwn(props, "selected")
      ? props.selected
      : internalSelected &&
          !(internalSelected instanceof Date) &&
          !Array.isArray(internalSelected)
        ? internalSelected
        : undefined;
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

    return (
      <Calendar
        {...calendarProps}
        selected={selectedRange}
        onSelect={handleSelect}
      />
    );
  })();

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger
        render={
          <Button
            variant="secondary"
            data-empty={!selected}
            className="justify-between"
          >
            {displayDateLabel() || props.placeholder || t("pickADate")}
            <CalendarIcon data-icon="inline-end" />
          </Button>
        }
      />
      {formFields}
      <PopoverContent className="w-auto p-0" align="start">
        {calendar}
      </PopoverContent>
    </Popover>
  );
};

export default DatePicker;
