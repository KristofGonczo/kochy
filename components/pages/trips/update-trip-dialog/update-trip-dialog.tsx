"use client";

import TripForm, {
  getTripFormValues,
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
import { startTransition, useActionState } from "react";

type UpdateActionState = {
  errorMessage: string | null;
  values: TripFormValues | null;
  submissionCount: number;
};

type UpdateActionPayload = FormData | { type: "reset" };

const initialActionState: UpdateActionState = {
  errorMessage: null,
  values: null,
  submissionCount: 0,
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
        return {
          errorMessage: null,
          values: null,
          submissionCount: previousState.submissionCount + 1,
        };
      }

      const values = getTripFormValues(payload, getFormValues(trip));

      try {
        await updateTrip.mutateAsync({
          id: trip.id,
          name: values.name,
          from: formatDateOnly(values.from),
          to: formatDateOnly(values.to),
        });

        return {
          errorMessage: null,
          values: null,
          submissionCount: previousState.submissionCount + 1,
        };
      } catch (error) {
        if (!(error instanceof Error)) {
          throw error;
        }

        return {
          errorMessage: error.message,
          values,
          submissionCount: previousState.submissionCount + 1,
        };
      }
    },
    initialActionState,
  );

  const handleOpenChange = (isOpen: boolean) => {
    onOpenChange(isOpen);
    if (!isOpen) {
      updateTrip.reset();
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
          formKey={actionState.submissionCount}
          formValues={actionState.values ?? getFormValues(trip)}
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
