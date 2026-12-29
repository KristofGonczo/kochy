"use client";

import DatePicker from "@/components/date-picker/date-picker";
import { Field, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { parseDateOnly } from "@/lib/date";
import Form from "next/form";
import type { ReactNode } from "react";

export type TripFormValues = {
  name: string;
  from: Date;
  to: Date;
};

export const getTripFormValues = (
  formData: FormData,
  fallback: TripFormValues,
): TripFormValues => {
  const getFormValue = (name: string) => {
    const value = formData.get(name);
    return typeof value === "string" ? value : "";
  };
  const from = getFormValue("dateFrom");
  const to = getFormValue("dateTo");

  return {
    name: getFormValue("name"),
    from: from ? parseDateOnly(from) : fallback.from,
    to: to ? parseDateOnly(to) : fallback.to,
  };
};

type TripFormBaseProps = {
  formValues: TripFormValues;
  formKey: number | string;
  nameLabel: string;
  dateRangeLabel: string;
  children: ReactNode;
};

type TripFormProps = TripFormBaseProps &
  (
    | {
        formAction: (formData: FormData) => void | Promise<void>;
        onSubmit?: never;
      }
    | {
        formAction?: never;
        onSubmit: (values: TripFormValues) => void;
      }
  );

const TripForm = (props: TripFormProps) => {
  const {
    formValues,
    formKey,
    nameLabel,
    dateRangeLabel,
    children,
  } = props;
  const action = (formData: FormData) => {
    if (props.formAction) {
      return props.formAction(formData);
    }

    return props.onSubmit(getTripFormValues(formData, formValues));
  };

  return (
    <Form key={formKey} action={action}>
      <FieldGroup>
        <Field>
          <FieldLabel htmlFor="name">{nameLabel}</FieldLabel>
          <Input
            id="name"
            name="name"
            defaultValue={formValues.name}
          />
        </Field>
        <Field>
          <FieldLabel>{dateRangeLabel}</FieldLabel>
          <DatePicker
            mode="range"
            clearable={false}
            defaultValue={{ from: formValues.from, to: formValues.to }}
            name="date"
          />
        </Field>
        {children}
      </FieldGroup>
    </Form>
  );
};

export default TripForm;
