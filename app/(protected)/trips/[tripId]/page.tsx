import { caller } from "@/trpc/server";
import { TRPCError } from "@trpc/server";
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

  return (
    <>
      <h1>{trip.name}</h1>
      <pre>{JSON.stringify(trip, null, 2)}</pre>
    </>
  );
}
