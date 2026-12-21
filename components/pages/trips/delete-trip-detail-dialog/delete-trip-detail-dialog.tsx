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

const DeleteTripDetailDialog = ({
  detailId,
  tripId,
  open,
  onOpenChange,
}: {
  detailId: number;
  tripId: number;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) => {
  const t = useTranslations("DeleteTripDetailDialog");
  const trpc = useTRPC();
  const queryClient = useQueryClient();
  const router = useRouter();

  const deleteTripDetail = useMutation(
    trpc.tripDetails.delete.mutationOptions({
      onSuccess: () => {
        queryClient.invalidateQueries({
          queryKey: trpc.tripDetails.list.queryKey({ tripId }),
        });
        onOpenChange(false);
        router.refresh();
      },
    }),
  );

  return (
    <Dialog
      open={open}
      onOpenChange={(isOpen) => {
        if (!isOpen) {
          deleteTripDetail.reset();
        }
        onOpenChange(isOpen);
      }}
    >
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{t("title")}</DialogTitle>
          <DialogDescription>{t("description")}</DialogDescription>
        </DialogHeader>
        {deleteTripDetail.isError && (
          <p role="alert" className="text-sm text-destructive">
            {deleteTripDetail.error.message}
          </p>
        )}
        <DialogFooter>
          <DialogClose render={<Button type="button" variant="outline" />}>
            {t("cancel")}
          </DialogClose>
          <Button
            type="button"
            variant="destructive"
            onClick={() => deleteTripDetail.mutate({ id: detailId })}
            disabled={deleteTripDetail.isPending}
          >
            {deleteTripDetail.isPending ? t("deleting") : t("delete")}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};

export default DeleteTripDetailDialog;
