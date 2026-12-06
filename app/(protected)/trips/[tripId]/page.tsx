import { Card, CardContent } from "@/components/ui/card";
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible";
import { formatDateOnly, parseDateOnly } from "@/lib/date";
import { caller } from "@/trpc/server";
import { TRPCError } from "@trpc/server";
import { ChevronDown } from "lucide-react";
import { getFormatter } from "next-intl/server";
import { notFound } from "next/navigation";

export default async function Page({
  params,
}: {
  params: Promise<{ tripId: string }>;
}) {
  const { tripId } = await params;
  const trip = await caller.trips
    .get({ id: Number(tripId) })
    .catch((error: unknown) => {
      if (error instanceof TRPCError && error.code === "NOT_FOUND") notFound();
      throw error;
    });

  const formatter = await getFormatter();
  const days: { key: string; label: string }[] = [];
  const endDate = parseDateOnly(trip.endDate);
  const currentDate = parseDateOnly(trip.startDate);

  while (currentDate <= endDate) {
    days.push({
      key: formatDateOnly(currentDate),
      label: formatter.dateTime(currentDate),
    });
    currentDate.setDate(currentDate.getDate() + 1);
  }

  return (
    <>
      <h1>{trip.name}</h1>
      <div className="flex flex-col gap-2">
        <section>
          <p className="text-muted-foreground">
            Locations and routes for the whole trip will appear here.
          </p>
        </section>
        {days.map((day, index) => (
          <Card key={day.key}>
            <CardContent>
              <Collapsible defaultOpen>
                <CollapsibleTrigger className="flex w-full items-center justify-between">
                  <h2 className="mt-0 mb-0">{day.label}</h2>
                  <ChevronDown className="h-8 w-8" />
                </CollapsibleTrigger>
                <CollapsibleContent>
                  <p className="text-muted-foreground">
                    Locations and routes for this day will appear here.
                  </p>
                </CollapsibleContent>
              </Collapsible>
            </CardContent>
          </Card>
        ))}
      </div>
    </>
  );
}
