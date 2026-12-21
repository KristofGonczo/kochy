"use client";

import DeleteTripDetailDialog from "@/components/pages/trips/delete-trip-detail-dialog/delete-trip-detail-dialog";
import UpdateTripDetailsDialog from "@/components/pages/trips/update-trip-details-dialog/update-trip-details-dialog";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardAction,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { tripDetail } from "@/db/schema";
import { InferSelectModel } from "drizzle-orm/table";
import { Ellipsis, Pencil, Trash2 } from "lucide-react";
import { useTranslations } from "next-intl";
import { useState } from "react";

export type TripDetail = InferSelectModel<typeof tripDetail>;

const TripDetailCard = ({ detail }: { detail: TripDetail }) => {
  const t = useTranslations("TripDetailCardActions");
  const [editOpen, setEditOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);

  return (
    <>
      <Card className="rounded-2xl" size="sm">
        <CardHeader>
          <CardTitle>{detail.type}</CardTitle>
          <CardAction>
            <DropdownMenu>
              <DropdownMenuTrigger
                render={
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon-sm"
                    aria-label={t("moreActions")}
                  />
                }
              >
                <Ellipsis />
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                <DropdownMenuItem onClick={() => setEditOpen(true)}>
                  <Pencil />
                  {t("edit")}
                </DropdownMenuItem>
                <DropdownMenuItem
                  variant="destructive"
                  onClick={() => setDeleteOpen(true)}
                >
                  <Trash2 />
                  {t("delete")}
                </DropdownMenuItem>
              </DropdownMenuContent>
              <UpdateTripDetailsDialog
                detail={detail}
                open={editOpen}
                onOpenChange={setEditOpen}
              />
              <DeleteTripDetailDialog
                detailId={detail.id}
                tripId={detail.tripId}
                open={deleteOpen}
                onOpenChange={setDeleteOpen}
              />
            </DropdownMenu>
          </CardAction>
        </CardHeader>
        <CardContent>
          <pre className="overflow-x-auto whitespace-pre-wrap wrap-break-word font-mono text-xs">
            {JSON.stringify(detail.data, null, 2)}
          </pre>
        </CardContent>
      </Card>
    </>
  );
};

export default TripDetailCard;
