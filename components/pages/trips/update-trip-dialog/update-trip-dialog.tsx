"use client";

import DatePicker from "@/components/date-picker/date-picker";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Field, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import type { trip as tripSchema } from "@/db/schema";
import { formatDateOnly, parseDateOnly } from "@/lib/date";
import { useTRPC } from "@/trpc/client";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import type { InferSelectModel } from "drizzle-orm";
import { useTranslations } from "next-intl";
import Form from "next/form";
import { useRouter } from "next/navigation";
import { useState } from "react";

type UpdateTripFormValues = {
  name: string;
  from: Date;
  to: Date;
};

const getFormValues = (
  trip: InferSelectModel<typeof tripSchema>,
): UpdateTripFormValues => ({
  name: trip.name,
  from: parseDateOnly(trip.startDate),
  to: parseDateOnly(trip.endDate),
});

const UpdateTripDialog = ({
  trip,
  open,
  onOpenChange,
}: {
  trip: InferSelectModel<typeof tripSchema>;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) => {
  const t = useTranslations("UpdateTrip");
  const trpc = useTRPC();
  const queryClient = useQueryClient();
  const router = useRouter();
  const [formValues, setFormValues] = useState(() => getFormValues(trip));

  const updateTrip = useMutation(
    trpc.trips.update.mutationOptions({
      onSuccess: () => {
        queryClient.invalidateQueries({
          queryKey: trpc.trips.list.queryKey(),
        });
        onOpenChange(false);
        updateTrip.reset();
        router.refresh();
      },
    }),
  );

  const handleOpenChange = (isOpen: boolean) => {
    onOpenChange(isOpen);
    if (!isOpen) {
      updateTrip.reset();
      setFormValues(getFormValues(trip));
    }
  };

  const handleSubmit = () => {
    updateTrip.mutate({
      id: trip.id,
      name: formValues.name,
      from: formatDateOnly(formValues.from),
      to: formatDateOnly(formValues.to),
    });
  };

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{t("title")}</DialogTitle>
          <DialogDescription>{t("description")}</DialogDescription>
        </DialogHeader>
        <Form action={handleSubmit}>
          <FieldGroup>
            <Field>
              <FieldLabel htmlFor="name">{t("name")}</FieldLabel>
              <Input
                required
                name="name"
                value={formValues.name}
                onChange={(event) =>
                  setFormValues((values) => ({
                    ...values,
                    name: event.target.value,
                  }))
                }
              />
            </Field>
            <Field>
              <FieldLabel>{t("dateRange")}</FieldLabel>
              <DatePicker
                mode="range"
                selected={{ from: formValues.from, to: formValues.to }}
                onSelect={(range) =>
                  setFormValues((values) => ({
                    ...values,
                    from: range?.from ?? new Date(),
                    to: range?.to ?? new Date(),
                  }))
                }
              />
            </Field>
            {updateTrip.isError && (
              <p className="text-sm text-destructive">
                {updateTrip.error.message}
              </p>
            )}
            <DialogFooter>
              <DialogClose render={<Button type="button" variant="outline" />}>
                {t("cancel")}
              </DialogClose>
              <Button
                type="submit"
                disabled={
                  updateTrip.isPending ||
                  !formValues.name.trim() ||
                  !formValues.from ||
                  !formValues.to
                }
              >
                {updateTrip.isPending ? t("updating") : t("update")}
              </Button>
            </DialogFooter>
          </FieldGroup>
        </Form>
      </DialogContent>
    </Dialog>
  );
};

export default UpdateTripDialog;
