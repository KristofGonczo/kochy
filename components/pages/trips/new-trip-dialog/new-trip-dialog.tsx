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
  DialogTrigger,
} from "@/components/ui/dialog";
import { formatDateOnly } from "@/lib/date";
import { useTRPC } from "@/trpc/client";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Plus } from "lucide-react";
import { useTranslations } from "next-intl";
import { useRouter } from "next/navigation";
import { startTransition, useActionState, useState } from "react";

type CreateActionState = {
  errorMessage: string | null;
  values: TripFormValues | null;
  submissionCount: number;
};

type CreateActionPayload = FormData | { type: "reset" };

const initialActionState: CreateActionState = {
  errorMessage: null,
  values: null,
  submissionCount: 0,
};

const getInitialFormValues = (): TripFormValues => ({
  name: "",
  from: new Date(),
  to: new Date(),
});

const NewTripDialog = ({ triggerLabel }: { triggerLabel?: string }) => {
  const t = useTranslations("NewTrip");
  const trpc = useTRPC();
  const queryClient = useQueryClient();
  const router = useRouter();
  const [open, setOpen] = useState(false);

  const createTrip = useMutation(
    trpc.trips.create.mutationOptions({
      onSuccess: () => {
        queryClient.invalidateQueries({
          queryKey: trpc.trips.list.queryKey(),
        });
        setOpen(false);
        router.refresh();
      },
    }),
  );

  const [actionState, formAction, isPending] = useActionState(
    async (
      previousState: CreateActionState,
      payload: CreateActionPayload,
    ): Promise<CreateActionState> => {
      if (!(payload instanceof FormData)) {
        return {
          errorMessage: null,
          values: null,
          submissionCount: previousState.submissionCount + 1,
        };
      }

      const values = getTripFormValues(payload, getInitialFormValues());

      try {
        await createTrip.mutateAsync({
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

  return (
    <Dialog
      open={open}
      onOpenChange={(isOpen) => {
        setOpen(isOpen);
        createTrip.reset();
        startTransition(() => formAction({ type: "reset" }));
      }}
    >
      <DialogTrigger
        render={
          <Button
            type="button"
            size={triggerLabel ? "default" : "icon"}
            aria-label={t("open")}
          >
            {triggerLabel || <Plus />}
          </Button>
        }
      />
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{t("title")}</DialogTitle>
          <DialogDescription>{t("description")}</DialogDescription>
        </DialogHeader>
        <TripForm
          formKey={actionState.submissionCount}
          formValues={actionState.values ?? getInitialFormValues()}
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
              {isPending ? t("creating") : t("create")}
            </Button>
          </DialogFooter>
        </TripForm>
      </DialogContent>
    </Dialog>
  );
};

export default NewTripDialog;
