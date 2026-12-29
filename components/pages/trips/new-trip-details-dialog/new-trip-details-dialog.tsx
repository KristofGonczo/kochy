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
import {
  BedDouble,
  Bus,
  Check,
  FerrisWheel,
  NotebookText,
  Plus,
} from "lucide-react";
import { useTranslations } from "next-intl";
import { useRouter } from "next/navigation";
import { startTransition, useActionState, useState } from "react";

type TripDetailType = (typeof tripDetailType.enumValues)[number];

type SubmittedValues = {
  title: string;
  text: string;
  startTime: string;
  endTime: string;
};

type CreateActionState = {
  errorMessage: string | null;
  values: SubmittedValues | null;
  submissionCount: number;
};

type CreateActionPayload = FormData | { type: "reset" };

const initialActionState: CreateActionState = {
  errorMessage: null,
  values: null,
  submissionCount: 0,
};

const getFormValue = (formData: FormData, name: string) => {
  const value = formData.get(name);
  return typeof value === "string" ? value : "";
};

const detailTypes = [
  { value: "NOTE", label: "note", icon: NotebookText },
  { value: "TRANSFER", label: "transfer", icon: Bus, disabled: true },
  { value: "LODGING", label: "lodging", icon: BedDouble, disabled: true },
  { value: "ACTIVITY", label: "activity", icon: FerrisWheel, disabled: true },
] as const;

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
  const typeLabels: Record<(typeof detailTypes)[number]["value"], string> = {
    NOTE: t("note"),
    TRANSFER: t("transfer"),
    LODGING: t("lodging"),
    ACTIVITY: t("activity"),
  };
  const trpc = useTRPC();
  const queryClient = useQueryClient();
  const createTripDetail = useMutation(
    trpc.tripDetails.create.mutationOptions({
      onSuccess: () => {
        queryClient.invalidateQueries({
          queryKey: trpc.tripDetails.list.queryKey({ tripId }),
        });
        setOpen(false);
        setStep("type");
        setSelectedType("NOTE");
        router.refresh();
      },
    }),
  );
  const router = useRouter();

  const [open, setOpen] = useState(false);
  const [step, setStep] = useState<"type" | "details">("type");
  const [selectedType, setSelectedType] = useState<TripDetailType>("NOTE");

  const [actionState, formAction, isPending] = useActionState(
    async (
      previousState: CreateActionState,
      payload: CreateActionPayload,
    ): Promise<CreateActionState> => {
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
        await createTripDetail.mutateAsync({
          tripId,
          title: values.title,
          startTime: values.startTime || null,
          endTime: values.endTime || null,
          type: selectedType,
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

  return (
    <Dialog
      open={open}
      onOpenChange={(isOpen) => {
        setOpen(isOpen);
        if (!isOpen) {
          setStep("type");
          setSelectedType("NOTE");
          createTripDetail.reset();
          startTransition(() => formAction({ type: "reset" }));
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
                const Icon = type.icon;
                const selected = selectedType === type.value;
                const disabled = "disabled" in type;

                return (
                  <label
                    key={type.value}
                    htmlFor={`detail-type-${type.value}`}
                    className={`flex items-center gap-3 rounded-2xl border border-border p-4 transition-colors ${
                      disabled
                        ? "cursor-not-allowed opacity-50"
                        : "cursor-pointer hover:bg-muted/50"
                    } has-[:checked]:border-primary has-[:checked]:bg-primary/5 has-[:focus-visible]:ring-3 has-[:focus-visible]:ring-ring/30`}
                  >
                    <input
                      id={`detail-type-${type.value}`}
                      className="sr-only"
                      type="radio"
                      name="detail-type"
                      value={type.value}
                      checked={selected}
                      disabled={disabled}
                      onChange={() => {
                        if (!disabled) {
                          setSelectedType(type.value);
                        }
                      }}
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
            key={`${open}-${actionState.submissionCount}`}
            type={selectedType}
            startTime={actionState.values?.startTime}
            endTime={actionState.values?.endTime}
            defaultDate={actionState.values ? null : defaultDate}
            initialTitle={actionState.values?.title}
            initialText={actionState.values?.text}
            formAction={formAction}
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
              <Button
                type="button"
                variant="outline"
                onClick={() => setStep("type")}
              >
                {t("back")}
              </Button>
              <Button type="submit" disabled={isPending}>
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
