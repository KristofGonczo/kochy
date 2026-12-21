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
import { useState } from "react";
import { z } from "zod";

type JsonData = z.infer<ReturnType<typeof z.json>>;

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
  const [submissionError, setSubmissionError] = useState<string | null>(null);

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

  const handleOpenChange = (isOpen: boolean) => {
    onOpenChange(isOpen);
    if (!isOpen) {
      updateTripDetail.reset();
      setSubmissionError(null);
    }
  };

  const handleSubmit = (formData: FormData) => {
    setSubmissionError(null);

    const rawData = formData.get("data");
    if (typeof rawData !== "string") {
      setSubmissionError(t("invalidJson"));
      return;
    }

    let data: JsonData;
    try {
      data = z.json().parse(JSON.parse(rawData));
    } catch {
      setSubmissionError(t("invalidJson"));
      return;
    }

    const date = formData.get("date");
    updateTripDetail.mutate({
      id: detail.id,
      tripId: detail.tripId,
      date: typeof date === "string" && date !== "" ? date : null,
      type: "NOTE",
      data,
    });
  };

  const errorMessage =
    submissionError ??
    (updateTripDetail.isError ? updateTripDetail.error.message : null);

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{t("title")}</DialogTitle>
          <DialogDescription>{t("description")}</DialogDescription>
        </DialogHeader>
        <TripDetailForm
          date={detail.date}
          initialData={detail.data}
          onSubmit={handleSubmit}
          dateLabel={t("date")}
          typeLabel={t("type")}
          noteLabel={t("note")}
          dataLabel={t("data")}
        >
          {errorMessage && (
            <p role="alert" className="text-sm text-destructive">
              {errorMessage}
            </p>
          )}
          <DialogFooter>
            <DialogClose render={<Button type="button" variant="outline" />}>
              {t("cancel")}
            </DialogClose>
            <Button type="submit" disabled={updateTripDetail.isPending}>
              {t("save")}
            </Button>
          </DialogFooter>
        </TripDetailForm>
      </DialogContent>
    </Dialog>
  );
};

export default UpdateTripDetailsDialog;
