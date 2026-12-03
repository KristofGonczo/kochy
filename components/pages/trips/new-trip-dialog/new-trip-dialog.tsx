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
import { Input } from "@/components/ui/input";
import { formatDateOnly } from "@/lib/date";
import { useTRPC } from "@/trpc/client";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Plus } from "lucide-react";
import { useTranslations } from "next-intl";
import Form from "next/form";
import { useRouter } from "next/navigation";
import { useState } from "react";

type NewTripFormValues = {
  name: string;
  from: Date;
  to: Date;
};

const NewTripDialog = ({ triggerLabel }: { triggerLabel?: string }) => {
  const t = useTranslations("NewTrip");
  const trpc = useTRPC();
  const queryClient = useQueryClient();
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [formValues, setFormValues] = useState<NewTripFormValues>({
    name: "",
    from: new Date(),
    to: new Date(),
  });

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

  const handleSubmit = (formData: FormData) => {
    createTrip.mutate({
      name: formValues.name,
      from: formatDateOnly(formValues.from),
      to: formatDateOnly(formValues.to),
    });
  };

  return (
    <Dialog
      open={open}
      onOpenChange={(open) => {
        setOpen(open);
        createTrip.reset();
        setFormValues({
          name: "",
          from: new Date(),
          to: new Date(),
        });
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
              <FieldLabel htmlFor="name">{t("name")}</FieldLabel>
              <Input
                required
                name="name"
                value={formValues.name}
                onChange={(event) =>
                  setFormValues((values) => ({
                    ...values,
                    name: event.target.value,
                  }))
                }
              />
            </Field>
            <Field>
              <FieldLabel>{t("dateRange")}</FieldLabel>
              <DatePicker
                mode="range"
                selected={{ from: formValues.from, to: formValues.to }}
                onSelect={(range) =>
                  setFormValues((values) => ({
                    ...values,
                    from: range?.from ?? new Date(),
                    to: range?.to ?? new Date(),
                  }))
                }
              />
            </Field>
            {createTrip.isError && (
              <p className="text-sm text-destructive">
                {createTrip.error.message}
              </p>
            )}
            <DialogFooter>
              <DialogClose render={<Button type="button" variant="outline" />}>
                {t("cancel")}
              </DialogClose>
              <Button
                type="submit"
                disabled={
                  createTrip.isPending || !formValues.from || !formValues.to
                }
              >
                {createTrip.isPending ? t("creating") : t("create")}
              </Button>
            </DialogFooter>
          </FieldGroup>
        </Form>
      </DialogContent>
    </Dialog>
  );
};

export default NewTripDialog;
