import { trip, tripDetail, tripDetailType } from "@/db/schema";
import { TRPCError } from "@trpc/server";
import { eq } from "drizzle-orm";
import { InferSelectModel } from "drizzle-orm/table";
import { z } from "zod";
import { protectedProcedure } from "../init";

type TripDetail = InferSelectModel<typeof tripDetail>;

const detailInput = z.object({
  tripId: z.number().int().positive(),
  date: z.iso.date().nullable().optional(),
  type: z.enum(tripDetailType.enumValues),
  data: z.json(),
});

export const tripDetailsRouter = {
  list: protectedProcedure
    .input(z.object({ tripId: z.number().int().positive() }))
    .query(async ({ ctx, input }) => {
      const details = await ctx.runAsUser((tx) =>
        tx.select().from(tripDetail).where(eq(tripDetail.tripId, input.tripId)),
      );
      const byDate: Record<string, TripDetail[]> = {};
      const undated: TripDetail[] = [];

      details.forEach((detail) => {
        if (!detail.date) {
          undated.push(detail);
        } else {
          (byDate[detail.date] ??= []).push(detail);
        }
      });

      return { byDate, undated };
    }),
  create: protectedProcedure
    .input(detailInput)
    .mutation(async ({ ctx, input }) =>
      ctx.runAsUser(async (tx) => {
        const [foundTrip] = await tx
          .select({ startDate: trip.startDate, endDate: trip.endDate })
          .from(trip)
          .where(eq(trip.id, input.tripId))
          .limit(1);

        if (!foundTrip) {
          throw new TRPCError({ code: "NOT_FOUND" });
        }

        if (
          input.date &&
          (input.date < foundTrip.startDate || input.date > foundTrip.endDate)
        ) {
          throw new TRPCError({ code: "BAD_REQUEST" });
        }

        const [createdDetail] = await tx
          .insert(tripDetail)
          .values(input)
          .returning();

        return createdDetail;
      }),
    ),
  update: protectedProcedure
    .input(detailInput.extend({ id: z.number().int().positive() }))
    .mutation(({ input }) => {
      console.log(input);
    }),
  delete: protectedProcedure
    .input(z.object({ id: z.number().int().positive() }))
    .mutation(({ input }) => {
      console.log(input);
    }),
};
