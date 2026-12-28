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
import { tripDetailType } from "@/db/schema";
import { useTRPC } from "@/trpc/client";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Check, FileText, Plus } from "lucide-react";
import { useTranslations } from "next-intl";
import { useRouter } from "next/navigation";
import { useState } from "react";

type TripDetailType = (typeof tripDetailType.enumValues)[number];

const detailTypes = [
  { value: "NOTE", label: "note" },
] as const satisfies readonly { value: TripDetailType; label: "note" }[];

const detailTypeIcons: Record<TripDetailType, typeof FileText> = {
  NOTE: FileText,
};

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
  const typeLabels: Record<TripDetailType, string> = { NOTE: t("note") };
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
  const [step, setStep] = useState<"type" | "details">("type");
  const [selectedType, setSelectedType] = useState<TripDetailType>("NOTE");
  const [submissionError, setSubmissionError] = useState<string | null>(null);

  const handleSubmit = (formData: FormData) => {
    setSubmissionError(null);
    const text = formData.get("text");
    if (typeof text !== "string") {
      setSubmissionError(t("invalidText"));
      return;
    }
    const startTime = formData.get("timeFrom");
    const endTime = formData.get("timeTo");

    createTripDetail.mutate({
      tripId,
      startTime:
        typeof startTime === "string" && startTime !== "" ? startTime : null,
      endTime: typeof endTime === "string" && endTime !== "" ? endTime : null,
      type: selectedType,
      data: { text },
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
          setStep("type");
          setSelectedType("NOTE");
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
          <DialogDescription>
            {step === "type" ? t("typeDescription") : t("description")}
          </DialogDescription>
        </DialogHeader>
        {step === "type" ? (
          <>
            <fieldset aria-label={t("type")} className="grid gap-3">
              {detailTypes.map((type) => {
                const Icon = detailTypeIcons[type.value];
                const selected = selectedType === type.value;

                return (
                  <label
                    key={type.value}
                    htmlFor={`detail-type-${type.value}`}
                    className="flex cursor-pointer items-center gap-3 rounded-2xl border border-border p-4 transition-colors hover:bg-muted/50 has-[:checked]:border-primary has-[:checked]:bg-primary/5 has-[:focus-visible]:ring-3 has-[:focus-visible]:ring-ring/30"
                  >
                    <input
                      id={`detail-type-${type.value}`}
                      className="sr-only"
                      type="radio"
                      name="detail-type"
                      value={type.value}
                      checked={selected}
                      onChange={() => setSelectedType(type.value)}
                    />
                    <Icon aria-hidden="true" className="size-5" />
                    <span className="flex-1">{typeLabels[type.value]}</span>
                    {selected && (
                      <Check aria-hidden="true" className="size-4" />
                    )}
                  </label>
                );
              })}
            </fieldset>
            <DialogFooter>
              <DialogClose render={<Button type="button" variant="outline" />}>
                {t("cancel")}
              </DialogClose>
              <Button type="button" onClick={() => setStep("details")}>
                {t("continue")}
              </Button>
            </DialogFooter>
          </>
        ) : (
          <TripDetailForm
            type={selectedType}
            defaultDate={defaultDate}
            onSubmit={handleSubmit}
            startTimeLabel={t("startTime")}
            endTimeLabel={t("endTime")}
            textLabel={t("text")}
            previewLabel={t("preview")}
          >
            {errorMessage && (
              <p role="alert" className="text-sm text-destructive">
                {errorMessage}
              </p>
            )}
            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setStep("type")}
              >
                {t("back")}
              </Button>
              <DialogClose render={<Button type="button" variant="outline" />}>
                {t("cancel")}
              </DialogClose>
              <Button type="submit" disabled={createTripDetail.isPending}>
                {t("save")}
              </Button>
            </DialogFooter>
          </TripDetailForm>
        )}
      </DialogContent>
    </Dialog>
  );
};

export default NewTripDetailsDialog;
