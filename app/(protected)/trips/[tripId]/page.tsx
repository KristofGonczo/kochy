import TripDetails from "@/components/pages/trips/trip-details/trip-details";
import {
  Card,
  CardAction,
  CardContent,
  CardHeader,
  CardTitle,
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
      <h1 className="font-heading mt-10 mb-4 text-4xl font-bold tracking-tight">
        {trip.name}
      </h1>
      <div className="flex flex-col gap-2">
        <section>
          <TripDetails
            tripDetails={tripDetails.undated}
            emptyMessage={t("tripWideEmpty")}
            addItemLabel={tTripDetails("addItineraryItem")}
            tripId={trip.id}
            date={null}
          />
        </section>
        {days.map((day) => (
          <Collapsible key={day.key} defaultOpen render={<Card />}>
            <CollapsibleTrigger>
              <CardHeader>
                <CardTitle className="text-start">{day.label}</CardTitle>
                <CardAction>
                  <ChevronDown />
                </CardAction>
              </CardHeader>
            </CollapsibleTrigger>
            <CollapsibleContent render={<CardContent />}>
              <TripDetails
                tripDetails={tripDetails.byDate[day.key] ?? []}
                emptyMessage={t("dayEmpty")}
                addItemLabel={tTripDetails("addItineraryItem")}
                tripId={trip.id}
                date={day.key}
              />
            </CollapsibleContent>
          </Collapsible>
        ))}
      </div>
    </>
  );
}
