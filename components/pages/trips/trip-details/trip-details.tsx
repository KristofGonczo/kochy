import NewTripDetailsDialog from "@/components/pages/trips/new-trip-details-dialog/new-trip-details-dialog";
import type { TripDetail } from "@/components/pages/trips/trip-details/trip-detail-card";
import TripDetailCard from "@/components/pages/trips/trip-details/trip-detail-card";
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
} from "@/components/ui/empty";

export default function TripDetails({
  tripDetails,
  emptyMessage,
  addItemLabel,
  tripId,
  defaultDate,
}: {
  tripDetails: TripDetail[];
  emptyMessage: string;
  addItemLabel: string;
  tripId?: number;
  defaultDate?: string | null;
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
              defaultDate={defaultDate ?? null}
              triggerLabel={addItemLabel}
            />
          </EmptyContent>
        </Empty>
      ) : (
        <div className="grid grid-cols-1 gap-2 md:grid-cols-2 lg:grid-cols-3">
          {tripDetails.map((detail) => (
            <TripDetailCard key={detail.id} detail={detail} />
          ))}
        </div>
      )}
    </>
  );
}
