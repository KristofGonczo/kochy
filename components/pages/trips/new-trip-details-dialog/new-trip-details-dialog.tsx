"use client";

import TripDetailForm from "@/components/pages/trips/trip-detail-form/trip-detail-form";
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
import { useTRPC } from "@/trpc/client";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Plus } from "lucide-react";
import { useTranslations } from "next-intl";
import { useRouter } from "next/navigation";
import { useState } from "react";

const NewTripDetailsDialog = ({
  tripId,
  defaultDate,
  triggerLabel,
}: {
  tripId: number;
  defaultDate: string | null;
  triggerLabel?: string;
}) => {
  const t = useTranslations("NewTripDetailsDialog");
  const trpc = useTRPC();
  const queryClient = useQueryClient();
  const createTripDetail = useMutation(
    trpc.tripDetails.create.mutationOptions({
      onSuccess: () => {
        queryClient.invalidateQueries({
          queryKey: trpc.tripDetails.list.queryKey({ tripId }),
        });
        setOpen(false);
        router.refresh();
      },
    }),
  );
  const router = useRouter();

  const [open, setOpen] = useState(false);
  const [submissionError, setSubmissionError] = useState<string | null>(null);

  const handleSubmit = (formData: FormData) => {
    setSubmissionError(null);
    const startTime = formData.get("timeFrom");
    const endTime = formData.get("timeTo");

    createTripDetail.mutate({
      tripId,
      startTime:
        typeof startTime === "string" && startTime !== "" ? startTime : null,
      endTime: typeof endTime === "string" && endTime !== "" ? endTime : null,
      type: "NOTE",
      data: JSON.parse(formData.get("data") as string),
    });
  };

  const errorMessage =
    submissionError ??
    (createTripDetail.isError ? createTripDetail.error.message : null);

  return (
    <Dialog
      open={open}
      onOpenChange={(isOpen) => {
        setOpen(isOpen);
        if (!isOpen) {
          createTripDetail.reset();
          setSubmissionError(null);
        }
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
        <TripDetailForm
          defaultDate={defaultDate}
          onSubmit={handleSubmit}
          startTimeLabel={t("startTime")}
          endTimeLabel={t("endTime")}
          typeLabel={t("type")}
          noteLabel={t("note")}
          dataLabel={t("data")}
        >
          {errorMessage && (
            <p className="text-sm text-destructive">{errorMessage}</p>
          )}
          <DialogFooter>
            <DialogClose render={<Button type="button" variant="outline" />}>
              {t("cancel")}
            </DialogClose>
            <Button type="submit" disabled={createTripDetail.isPending}>
              {t("save")}
            </Button>
          </DialogFooter>
        </TripDetailForm>
      </DialogContent>
    </Dialog>
  );
};

export default NewTripDetailsDialog;
