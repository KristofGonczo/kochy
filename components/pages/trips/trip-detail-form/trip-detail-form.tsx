"use client";

import DatePicker from "@/components/date-picker/date-picker";
import { Field, FieldGroup, FieldLabel } from "@/components/ui/field";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { parseDateOnly, parseDateTimeLocal } from "@/lib/date";
import Form from "next/form";
import type { ReactNode } from "react";
import type { DateRange } from "react-day-picker";

const TripDetailForm = ({
  startTime,
  endTime,
  defaultDate,
  initialData,
  onSubmit,
  startTimeLabel,
  endTimeLabel,
  typeLabel,
  noteLabel,
  dataLabel,
  children,
}: {
  startTime?: string | null;
  endTime?: string | null;
  defaultDate: string | null;
  initialData?: unknown;
  onSubmit: (formData: FormData) => void;
  startTimeLabel: string;
  endTimeLabel: string;
  typeLabel: string;
  noteLabel: string;
  dataLabel: string;
  children: ReactNode;
}) => {
  const defaultValue: DateRange | undefined = startTime
    ? {
        from: parseDateTimeLocal(startTime),
        ...(endTime ? { to: parseDateTimeLocal(endTime) } : {}),
      }
    : !endTime && defaultDate
      ? { from: parseDateOnly(defaultDate) }
      : undefined;
  const defaultEndValue =
    !startTime && endTime ? parseDateTimeLocal(endTime) : undefined;

  return (
    <Form action={onSubmit}>
      <FieldGroup>
        <Field>
          <FieldLabel>{`${startTimeLabel} - ${endTimeLabel}`}</FieldLabel>
          <DatePicker
            mode="range"
            name="time"
            startTimeInputId="start-time-input"
            startTimeLabel={startTimeLabel}
            endTimeInputId="end-time-input"
            endTimeLabel={endTimeLabel}
            withTime
            defaultValue={defaultValue}
            defaultEndValue={defaultEndValue}
          />
        </Field>
        <Field>
          <FieldLabel htmlFor="type">{typeLabel}</FieldLabel>
          <Select name="type" defaultValue="NOTE">
            <SelectTrigger id="type">
              <SelectValue>{noteLabel}</SelectValue>
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="NOTE">{noteLabel}</SelectItem>
            </SelectContent>
          </Select>
        </Field>
        <Field>
          <FieldLabel htmlFor="data">{dataLabel}</FieldLabel>
          <Textarea
            id="data"
            name="data"
            required
            defaultValue={JSON.stringify(initialData ?? {}, null, 2)}
          />
        </Field>
        {children}
      </FieldGroup>
    </Form>
  );
};

export default TripDetailForm;
