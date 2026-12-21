import NoTrips from "@/components/pages/trips/no-trips/no-trips";
import TripCard from "@/components/pages/trips/trip-card/trip-card";
import TripsControls from "@/components/pages/trips/trips-controls/trips-controls";
import { caller } from "@/trpc/server";
import { getTranslations } from "next-intl/server";

export default async function Page() {
  const t = await getTranslations("Trips");
  const trips = await caller.trips.list();

  return (
    <>
      {trips.length === 0 ? (
        <div className="h-full flex items-center">
          <NoTrips />
        </div>
      ) : (
        <>
          <div>
            <h1 className="font-heading mt-10 mb-4 text-4xl font-bold tracking-tight">
              {t("title")}
            </h1>
          </div>
          <div>
            <TripsControls />
          </div>
          <div className="mt-2 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
            {trips.map((trip) => (
              <TripCard key={trip.id} trip={trip} />
            ))}
          </div>
        </>
      )}
    </>
  );
}
