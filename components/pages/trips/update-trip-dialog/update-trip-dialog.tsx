"use client";

import TripForm, {
  type TripFormValues,
} from "@/components/pages/trips/trip-form/trip-form";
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
import type { trip as tripSchema } from "@/db/schema";
import { formatDateOnly, parseDateOnly } from "@/lib/date";
import { useTRPC } from "@/trpc/client";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import type { InferSelectModel } from "drizzle-orm";
import { useTranslations } from "next-intl";
import { useRouter } from "next/navigation";
import { startTransition, useActionState, useState } from "react";

type UpdateActionState = {
  errorMessage: string | null;
};

type UpdateActionPayload = FormData | { type: "reset" };

const initialActionState: UpdateActionState = {
  errorMessage: null,
};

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

  const [actionState, formAction, isPending] = useActionState(
    async (
      previousState: UpdateActionState,
      payload: UpdateActionPayload,
    ): Promise<UpdateActionState> => {
      if (!(payload instanceof FormData)) {
        return initialActionState;
      }

      try {
        await updateTrip.mutateAsync({
          id: trip.id,
          name: formValues.name,
          from: formatDateOnly(formValues.from),
          to: formatDateOnly(formValues.to),
        });

        return {
          errorMessage: null,
        };
      } catch (error) {
        if (!(error instanceof Error)) {
          throw error;
        }

        return {
          errorMessage: error.message,
        };
      }
    },
    initialActionState,
  );

  const handleOpenChange = (isOpen: boolean) => {
    onOpenChange(isOpen);
    if (!isOpen) {
      updateTrip.reset();
      setFormValues(getFormValues(trip));
      startTransition(() => formAction({ type: "reset" }));
    }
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
          formAction={formAction}
          nameLabel={t("name")}
          dateRangeLabel={t("dateRange")}
        >
          {actionState.errorMessage && (
            <p role="alert" className="text-sm text-destructive">
              {actionState.errorMessage}
            </p>
          )}
          <DialogFooter>
            <DialogClose render={<Button type="button" variant="outline" />}>
              {t("cancel")}
            </DialogClose>
            <Button type="submit" disabled={isPending}>
              {isPending ? t("updating") : t("update")}
            </Button>
          </DialogFooter>
        </TripForm>
      </DialogContent>
    </Dialog>
  );
};

export default UpdateTripDialog;
