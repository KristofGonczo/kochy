"use client";

import DatePicker from "@/components/date-picker/date-picker";
import { Field, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { tripDetailType } from "@/db/schema";
import { parseDateOnly, parseDateTimeLocal } from "@/lib/date";
import Form from "next/form";
import type { ComponentType, ReactNode } from "react";
import { useState } from "react";
import type { DateRange } from "react-day-picker";
import ReactMarkdown from "react-markdown";

type TripDetailType = (typeof tripDetailType.enumValues)[number];

type DetailFieldProps = {
  initialText: string;
  textLabel: string;
  previewLabel: string;
};

const NoteFields = ({
  initialText,
  textLabel,
  previewLabel,
}: DetailFieldProps) => {
  const [text, setText] = useState(initialText);

  return (
    <Field>
      <FieldLabel htmlFor="text">{textLabel}</FieldLabel>
      <Textarea
        id="text"
        name="text"
        rows={8}
        value={text}
        onChange={(event) => setText(event.target.value)}
      />
      <div
        aria-label={previewLabel}
        className="min-h-16 rounded-2xl border bg-muted/30 p-3 text-sm [&_a]:text-primary [&_a]:underline [&_h1]:mb-2 [&_h1]:text-xl [&_h2]:mb-2 [&_h2]:text-lg [&_li]:ml-5 [&_li]:list-disc [&_ol]:my-2 [&_p]:my-2 [&_ul]:my-2"
      >
        <p className="mb-2 text-xs font-medium text-muted-foreground">
          {previewLabel}
        </p>
        <ReactMarkdown>{text}</ReactMarkdown>
      </div>
    </Field>
  );
};

const detailFields: Record<TripDetailType, ComponentType<DetailFieldProps>> = {
  NOTE: NoteFields,
};

const TripDetailForm = ({
  type,
  startTime,
  endTime,
  defaultDate,
  initialTitle,
  initialText,
  formAction,
  startTimeLabel,
  endTimeLabel,
  detailTitleLabel,
  textLabel,
  previewLabel,
  children,
}: {
  type: TripDetailType;
  startTime?: string | null;
  endTime?: string | null;
  defaultDate: string | null;
  initialTitle?: string;
  initialText?: string;
  formAction: (formData: FormData) => void;
  startTimeLabel: string;
  endTimeLabel: string;
  detailTitleLabel: string;
  textLabel: string;
  previewLabel: string;
  children: ReactNode;
}) => {
  const parsedDefaultDate = defaultDate
    ? parseDateOnly(defaultDate)
    : undefined;
  const defaultValue: DateRange | undefined = startTime
    ? {
        from: parseDateTimeLocal(startTime),
        ...(endTime ? { to: parseDateTimeLocal(endTime) } : {}),
      }
    : !endTime && parsedDefaultDate
      ? { from: parsedDefaultDate, to: parsedDefaultDate }
      : undefined;
  const defaultEndValue =
    !startTime && endTime ? parseDateTimeLocal(endTime) : undefined;
  const TypeFields = detailFields[type];

  return (
    <Form action={formAction}>
      <FieldGroup>
        <Field>
          <FieldLabel htmlFor="detail-title">{detailTitleLabel}</FieldLabel>
          <Input
            id="detail-title"
            name="title"
            defaultValue={initialTitle ?? ""}
          />
        </Field>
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
        <TypeFields
          initialText={initialText ?? ""}
          textLabel={textLabel}
          previewLabel={previewLabel}
        />
        {children}
      </FieldGroup>
    </Form>
  );
};

export default TripDetailForm;
