"use client";

import DatePicker from "@/components/date-picker/date-picker";
import { Field, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import Form from "next/form";
import type { ReactNode } from "react";

export type TripFormValues = {
  name: string;
  from: Date;
  to: Date;
};

const TripForm = ({
  formValues,
  onFormValuesChange,
  onSubmit,
  nameLabel,
  dateRangeLabel,
  children,
}: {
  formValues: TripFormValues;
  onFormValuesChange: (values: TripFormValues) => void;
  onSubmit: (values: TripFormValues) => void;
  nameLabel: string;
  dateRangeLabel: string;
  children: ReactNode;
}) => {
  return (
    <Form action={() => onSubmit(formValues)}>
      <FieldGroup>
        <Field>
          <FieldLabel htmlFor="name">{nameLabel}</FieldLabel>
          <Input
            id="name"
            name="name"
            value={formValues.name}
            onChange={(event) =>
              onFormValuesChange({
                ...formValues,
                name: event.target.value,
              })
            }
          />
        </Field>
        <Field>
          <FieldLabel>{dateRangeLabel}</FieldLabel>
          <DatePicker
            mode="range"
            clearable={false}
            selected={{ from: formValues.from, to: formValues.to }}
            onSelect={(range) => {
              onFormValuesChange({
                ...formValues,
                from: range?.from ?? new Date(),
                to: range?.to ?? new Date(),
              });
            }}
          />
        </Field>
        {children}
      </FieldGroup>
    </Form>
  );
};

export default TripForm;
