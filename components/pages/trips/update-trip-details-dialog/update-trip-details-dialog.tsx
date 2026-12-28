"use client";

import TripDetailForm from "@/components/pages/trips/trip-detail-form/trip-detail-form";
import type { TripDetail } from "@/components/pages/trips/trip-details/trip-detail-card";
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
import { useTRPC } from "@/trpc/client";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useTranslations } from "next-intl";
import { useRouter } from "next/navigation";
import { startTransition, useActionState } from "react";

type SubmittedValues = {
  title: string;
  text: string;
  startTime: string;
  endTime: string;
};

type UpdateActionState = {
  errorMessage: string | null;
  values: SubmittedValues | null;
  submissionCount: number;
};

type UpdateActionPayload = FormData | { type: "reset" };

const initialActionState: UpdateActionState = {
  errorMessage: null,
  values: null,
  submissionCount: 0,
};

const getFormValue = (formData: FormData, name: string) => {
  const value = formData.get(name);
  return typeof value === "string" ? value : "";
};

const getDetailText = (detail: TripDetail) =>
  typeof detail.data === "object" &&
  detail.data !== null &&
  "text" in detail.data &&
  typeof detail.data.text === "string"
    ? detail.data.text
    : "";

const UpdateTripDetailsDialog = ({
  detail,
  open,
  onOpenChange,
}: {
  detail: TripDetail;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) => {
  const t = useTranslations("UpdateTripDetailsDialog");
  const trpc = useTRPC();
  const queryClient = useQueryClient();
  const router = useRouter();

  const updateTripDetail = useMutation(
    trpc.tripDetails.update.mutationOptions({
      onSuccess: () => {
        queryClient.invalidateQueries({
          queryKey: trpc.tripDetails.list.queryKey({ tripId: detail.tripId }),
        });
        onOpenChange(false);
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

      const values = {
        title: getFormValue(payload, "title"),
        text: getFormValue(payload, "text"),
        startTime: getFormValue(payload, "timeFrom"),
        endTime: getFormValue(payload, "timeTo"),
      };

      try {
        await updateTripDetail.mutateAsync({
          id: detail.id,
          tripId: detail.tripId,
          type: detail.type,
          title: values.title,
          startTime: values.startTime || null,
          endTime: values.endTime || null,
          data: { text: values.text },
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
      updateTripDetail.reset();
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
        <TripDetailForm
          key={`${detail.id}-${open}-${actionState.submissionCount}`}
          type={detail.type}
          startTime={actionState.values?.startTime ?? detail.startTime}
          endTime={actionState.values?.endTime ?? detail.endTime}
          defaultDate={null}
          initialTitle={actionState.values?.title ?? detail.title}
          initialText={actionState.values?.text ?? getDetailText(detail)}
          onSubmit={(formData) => formAction(formData)}
          startTimeLabel={t("startTime")}
          endTimeLabel={t("endTime")}
          detailTitleLabel={t("detailTitle")}
          textLabel={t("text")}
          previewLabel={t("preview")}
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
              {t("save")}
            </Button>
          </DialogFooter>
        </TripDetailForm>
      </DialogContent>
    </Dialog>
  );
};

export default UpdateTripDetailsDialog;
