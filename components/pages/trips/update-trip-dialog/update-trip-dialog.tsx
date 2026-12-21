"use client";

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
import TripForm, {
  type TripFormValues,
} from "@/components/pages/trips/trip-form/trip-form";
import type { trip as tripSchema } from "@/db/schema";
import { formatDateOnly, parseDateOnly } from "@/lib/date";
import { useTRPC } from "@/trpc/client";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import type { InferSelectModel } from "drizzle-orm";
import { useTranslations } from "next-intl";
import { useRouter } from "next/navigation";
import { useState } from "react";

const getFormValues = (
  trip: InferSelectModel<typeof tripSchema>,
): TripFormValues => ({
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

  const handleSubmit = (values: TripFormValues) => {
    updateTrip.mutate({
      id: trip.id,
      name: values.name,
      from: formatDateOnly(values.from),
      to: formatDateOnly(values.to),
    });
  };

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{t("title")}</DialogTitle>
          <DialogDescription>{t("description")}</DialogDescription>
        </DialogHeader>
        <TripForm
          formValues={formValues}
          onFormValuesChange={setFormValues}
          onSubmit={handleSubmit}
          nameLabel={t("name")}
          dateRangeLabel={t("dateRange")}
        >
          {updateTrip.isError && (
            <p className="text-sm text-destructive">
              {updateTrip.error.message}
            </p>
          )}
          <DialogFooter>
            <DialogClose render={<Button type="button" variant="outline" />}>
              {t("cancel")}
            </DialogClose>
            <Button type="submit" disabled={updateTrip.isPending}>
              {updateTrip.isPending ? t("updating") : t("update")}
            </Button>
          </DialogFooter>
        </TripForm>
      </DialogContent>
    </Dialog>
  );
};

export default UpdateTripDialog;
