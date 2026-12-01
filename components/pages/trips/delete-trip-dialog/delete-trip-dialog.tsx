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
} from "@/components/ui/dialog";
import { useTRPC } from "@/trpc/client";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useTranslations } from "next-intl";
import { useRouter } from "next/navigation";

const DeleteTripDialog = ({
  tripId,
  tripName,
  open,
  onOpenChange,
}: {
  tripId: number;
  tripName: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) => {
  const t = useTranslations("DeleteTripDialog");
  const trpc = useTRPC();
  const queryClient = useQueryClient();
  const router = useRouter();

  const deleteTrip = useMutation(
    trpc.trips.delete.mutationOptions({
      onSuccess: () => {
        queryClient.invalidateQueries({
          queryKey: trpc.trips.list.queryKey(),
        });
        onOpenChange(false);
        router.refresh();
      },
    }),
  );

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{t("title")}</DialogTitle>
          <DialogDescription>
            {t("description", { tripName })}
          </DialogDescription>
        </DialogHeader>
        <DialogFooter>
          <DialogClose render={<Button type="button" variant="outline" />}>
            {t("cancel")}
          </DialogClose>
          <Button
            type="button"
            variant="destructive"
            onClick={() => deleteTrip.mutate({ id: tripId })}
            disabled={deleteTrip.isPending}
          >
            {deleteTrip.isPending ? t("deleting") : t("delete")}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};

export default DeleteTripDialog;
