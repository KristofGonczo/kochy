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

type TripFormBaseProps = {
  formValues: TripFormValues;
  onFormValuesChange: (values: TripFormValues) => void;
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
  const { formValues, onFormValuesChange, nameLabel, dateRangeLabel, children } =
    props;
  const action = (formData: FormData) => {
    if (props.formAction) {
      return props.formAction(formData);
    }

    return props.onSubmit(formValues);
  };

  return (
    <Form action={action}>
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
