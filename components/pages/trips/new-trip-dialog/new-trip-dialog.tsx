"use client";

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
import TripForm, {
  type TripFormValues,
} from "@/components/pages/trips/trip-form/trip-form";
import { formatDateOnly } from "@/lib/date";
import { useTRPC } from "@/trpc/client";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Plus } from "lucide-react";
import { useTranslations } from "next-intl";
import { useRouter } from "next/navigation";
import { useState } from "react";

const NewTripDialog = ({ triggerLabel }: { triggerLabel?: string }) => {
  const t = useTranslations("NewTrip");
  const trpc = useTRPC();
  const queryClient = useQueryClient();
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [formValues, setFormValues] = useState<TripFormValues>({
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

  const handleSubmit = (values: TripFormValues) => {
    createTrip.mutate({
      name: values.name,
      from: formatDateOnly(values.from),
      to: formatDateOnly(values.to),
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
        <TripForm
          formValues={formValues}
          onFormValuesChange={setFormValues}
          onSubmit={handleSubmit}
          nameLabel={t("name")}
          dateRangeLabel={t("dateRange")}
        >
          {createTrip.isError && (
            <p className="text-sm text-destructive">
              {createTrip.error.message}
            </p>
          )}
          <DialogFooter>
            <DialogClose render={<Button type="button" variant="outline" />}>
              {t("cancel")}
            </DialogClose>
            <Button type="submit" disabled={createTrip.isPending}>
              {createTrip.isPending ? t("creating") : t("create")}
            </Button>
          </DialogFooter>
        </TripForm>
      </DialogContent>
    </Dialog>
  );
};

export default NewTripDialog;
