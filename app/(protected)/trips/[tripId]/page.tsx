import NewTripDetailsDialog from "@/components/pages/trips/new-trip-details-dialog/new-trip-details-dialog";
import TripDetails from "@/components/pages/trips/trip-details/trip-details";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardAction,
  CardContent,
  CardHeader,
} from "@/components/ui/card";
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible";
import { formatDateOnly, parseDateOnly } from "@/lib/date";
import { caller } from "@/trpc/server";
import { TRPCError } from "@trpc/server";
import { ChevronDown } from "lucide-react";
import { getFormatter, getTranslations } from "next-intl/server";
import { notFound } from "next/navigation";

export default async function Page({
  params,
}: {
  params: Promise<{ tripId: string }>;
}) {
  const formatter = await getFormatter();
  const t = await getTranslations("Trip");
  const tTripDetails = await getTranslations("TripDetails");
  const { tripId } = await params;

  const trip = await caller.trips
    .get({ id: Number(tripId) })
    .catch((error: unknown) => {
      if (error instanceof TRPCError && error.code === "NOT_FOUND") notFound();
      throw error;
    });
  const tripDetails = await caller.tripDetails.list({ tripId: trip.id });

  const days: { key: string; label: string }[] = [];
  const startDate = parseDateOnly(trip.startDate);
  const endDate = parseDateOnly(trip.endDate);

  while (startDate <= endDate) {
    const formattedDate = formatter.dateTime(startDate, {
      weekday: "long",
      month: "long",
      day: "numeric",
    });

    days.push({
      key: formatDateOnly(startDate),
      label: formattedDate.charAt(0).toUpperCase() + formattedDate.slice(1),
    });
    startDate.setDate(startDate.getDate() + 1);
  }

  return (
    <>
      <div className="flex flex-row items-end justify-between gap-4">
        <h1 className="font-heading mt-10 mb-4 text-4xl font-bold tracking-tight">
          {trip.name}
        </h1>
        <NewTripDetailsDialog tripId={trip.id} defaultDate={null} />
      </div>
      <div className="flex flex-col gap-2">
        <section>
          <h2 className="font-heading mb-2 text-xl font-bold tracking-tight">
            {t("generalDetails")}
          </h2>
          <TripDetails
            tripDetails={tripDetails.undated}
            emptyMessage={t("tripWideEmpty")}
            addItemLabel={tTripDetails("addItineraryItem")}
            tripId={trip.id}
            defaultDate={null}
          />
        </section>
        {days.map((day) => {
          const dayTripDetails = tripDetails.byDate[day.key] ?? [];

          return (
            <Collapsible key={day.key} defaultOpen render={<Card />}>
              <CardHeader className="flex flex-row items-center">
                <h2 className="font-heading flex-1 text-base font-medium">
                  <CollapsibleTrigger className="w-full text-start">
                    {day.label}
                  </CollapsibleTrigger>
                </h2>
                <CardAction className="flex items-center gap-1 self-center">
                  <NewTripDetailsDialog
                    tripId={trip.id}
                    defaultDate={day.key}
                  />
                  <CollapsibleTrigger
                    render={
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        className="group aria-expanded:bg-transparent"
                        aria-label={t("toggleDay", { date: day.label })}
                      >
                        <ChevronDown className="transition-transform duration-200 ease-in-out group-aria-expanded:rotate-180 motion-reduce:transition-none" />
                      </Button>
                    }
                  />
                </CardAction>
              </CardHeader>
              <CollapsibleContent
                render={
                  <CardContent className="h-(--collapsible-panel-height) overflow-hidden py-px transition-[height] duration-200 ease-in-out data-ending-style:h-0 data-starting-style:h-0 motion-reduce:transition-none" />
                }
              >
                <TripDetails
                  tripDetails={dayTripDetails}
                  emptyMessage={t("dayEmpty")}
                  addItemLabel={tTripDetails("addItineraryItem")}
                  tripId={trip.id}
                  defaultDate={day.key}
                />
              </CollapsibleContent>
            </Collapsible>
          );
        })}
      </div>
    </>
  );
}
