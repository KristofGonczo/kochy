"use client";

import DeleteTripDialog from "@/components/pages/trips/delete-trip-dialog/delete-trip-dialog";
import UpdateTripDialog from "@/components/pages/trips/update-trip-dialog/update-trip-dialog";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import type { trip as tripSchema } from "@/db/schema";
import type { InferSelectModel } from "drizzle-orm";
import { Ellipsis, Pencil, Trash2 } from "lucide-react";
import { useTranslations } from "next-intl";
import { useState } from "react";

const TripCardActions = ({
  trip,
}: {
  trip: InferSelectModel<typeof tripSchema>;
}) => {
  const t = useTranslations("TripCardActions");
  const [updateOpen, setUpdateOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger
          render={<Button type="button" variant="ghost" size="icon-sm" />}
        >
          <Ellipsis />
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end">
          <DropdownMenuItem onClick={() => setUpdateOpen(true)}>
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
      </DropdownMenu>
      <UpdateTripDialog
        trip={trip}
        open={updateOpen}
        onOpenChange={setUpdateOpen}
      />
      <DeleteTripDialog
        tripId={trip.id}
        tripName={trip.name}
        open={deleteOpen}
        onOpenChange={setDeleteOpen}
      />
    </>
  );
};

export default TripCardActions;
