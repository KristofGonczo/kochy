"use client";

import DatePicker from "@/components/date-picker/date-picker";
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
import { Field, FieldGroup, FieldLabel } from "@/components/ui/field";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { parseDateOnly } from "@/lib/date";
import { useTRPC } from "@/trpc/client";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Plus } from "lucide-react";
import { useTranslations } from "next-intl";
import Form from "next/form";
import { useRouter } from "next/navigation";
import { useState } from "react";

const NewTripDetailsDialog = ({
  tripId,
  date,
  triggerLabel,
}: {
  tripId: number;
  date: string | null;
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
    createTripDetail.mutate({
      tripId,
      date: formData.get("date") as string,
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
        <Form action={handleSubmit}>
          <FieldGroup>
            <Field>
              <FieldLabel htmlFor="date">{t("date")}</FieldLabel>
              <DatePicker
                mode="single"
                id="date"
                name="date"
                defaultValue={date ? parseDateOnly(date) : undefined}
              />
            </Field>
            <Field>
              <FieldLabel htmlFor="type">{t("type")}</FieldLabel>
              <Select name="type" defaultValue="NOTE">
                <SelectTrigger id="type">
                  <SelectValue>{t("note")}</SelectValue>
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="NOTE">{t("note")}</SelectItem>
                </SelectContent>
              </Select>
            </Field>
            <Field>
              <FieldLabel htmlFor="data">{t("data")}</FieldLabel>
              <Textarea id="data" name="data" required defaultValue="{}" />
            </Field>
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
          </FieldGroup>
        </Form>
      </DialogContent>
    </Dialog>
  );
};

export default NewTripDetailsDialog;
