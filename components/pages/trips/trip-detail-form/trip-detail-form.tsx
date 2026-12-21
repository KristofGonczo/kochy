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
import { parseDateOnly } from "@/lib/date";
import Form from "next/form";
import type { ReactNode } from "react";

const TripDetailForm = ({
  date,
  initialData,
  onSubmit,
  dateLabel,
  typeLabel,
  noteLabel,
  dataLabel,
  children,
}: {
  date: string | null;
  initialData?: unknown;
  onSubmit: (formData: FormData) => void;
  dateLabel: string;
  typeLabel: string;
  noteLabel: string;
  dataLabel: string;
  children: ReactNode;
}) => (
  <Form action={onSubmit}>
    <FieldGroup>
      <Field>
        <FieldLabel htmlFor="date">{dateLabel}</FieldLabel>
        <DatePicker
          mode="single"
          id="date"
          name="date"
          defaultValue={date ? parseDateOnly(date) : undefined}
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

export default TripDetailForm;
