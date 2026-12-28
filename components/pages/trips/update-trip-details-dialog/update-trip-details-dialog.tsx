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

  const handleOpenChange = (isOpen: boolean) => {
    onOpenChange(isOpen);
    if (!isOpen) {
      updateTripDetail.reset();
    }
  };

  const handleSubmit = (formData: FormData) => {
    const title = formData.get("title") as string | null;
    const text = formData.get("text") as string | null;
    const startTime = formData.get("timeFrom");
    const endTime = formData.get("timeTo");

    updateTripDetail.mutate({
      id: detail.id,
      tripId: detail.tripId,
      title: title ?? "",
      startTime:
        typeof startTime === "string" && startTime !== "" ? startTime : null,
      endTime: typeof endTime === "string" && endTime !== "" ? endTime : null,
      type: detail.type,
      data: { text: text ?? "" },
    });
  };

  const errorMessage = updateTripDetail.isError
    ? updateTripDetail.error.message
    : null;

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{t("title")}</DialogTitle>
          <DialogDescription>{t("description")}</DialogDescription>
        </DialogHeader>
        <TripDetailForm
          key={`${detail.id}-${open}`}
          type={detail.type}
          startTime={detail.startTime}
          endTime={detail.endTime}
          defaultDate={null}
          initialTitle={detail.title}
          initialText={
            typeof detail.data === "object" &&
            detail.data !== null &&
            "text" in detail.data &&
            typeof detail.data.text === "string"
              ? detail.data.text
              : ""
          }
          onSubmit={handleSubmit}
          startTimeLabel={t("startTime")}
          endTimeLabel={t("endTime")}
          detailTitleLabel={t("detailTitle")}
          textLabel={t("text")}
          previewLabel={t("preview")}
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
