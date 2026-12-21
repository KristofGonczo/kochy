import NewTripDetailsDialog from "@/components/pages/trips/new-trip-details-dialog/new-trip-details-dialog";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
} from "@/components/ui/empty";
import { tripDetail } from "@/db/schema";
import { InferSelectModel } from "drizzle-orm/table";

type TripDetail = InferSelectModel<typeof tripDetail>;

export default function TripDetails({
  tripDetails,
  emptyMessage,
  addItemLabel,
  tripId,
  date,
}: {
  tripDetails: TripDetail[];
  emptyMessage: string;
  addItemLabel: string;
  tripId?: number;
  date?: string | null;
}) {
  return (
    <>
      {tripDetails.length === 0 ? (
        <Empty className="border">
          <EmptyHeader>
            <EmptyDescription>{emptyMessage}</EmptyDescription>
          </EmptyHeader>
          <EmptyContent>
            <NewTripDetailsDialog
              tripId={tripId ?? 0}
              date={date ?? null}
              triggerLabel={addItemLabel}
            />
          </EmptyContent>
        </Empty>
      ) : (
        <div className="flex flex-col gap-2">
          {tripDetails.map((detail) => (
            <Card key={detail.id} className="rounded-2xl" size="sm">
              <CardHeader>
                <CardTitle>{detail.type}</CardTitle>
              </CardHeader>
              <CardContent>
                <pre className="overflow-x-auto whitespace-pre-wrap break-words font-mono text-xs">
                  {JSON.stringify(detail.data, null, 2)}
                </pre>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </>
  );
}
