import { trip } from "@/db/schema";
import { desc, eq } from "drizzle-orm";
import { InferSelectModel } from "drizzle-orm/table";
import { z } from "zod";
import { protectedProcedure } from "../init";

export const tripsRouter = {
  list: protectedProcedure.query(
    async ({ ctx }): Promise<InferSelectModel<typeof trip>[]> => {
      const trips = await ctx.runAsUser((tx) =>
        tx.select().from(trip).orderBy(desc(trip.startDate)),
      );

      return trips;
    },
  ),
  create: protectedProcedure
    .input(
      z
        .object({
          name: z.string().trim().min(1, { message: "Trips.nameRequired" }),
          from: z.iso.datetime().nonoptional({ message: "Trips.fromRequired" }),
          to: z.iso.datetime().nonoptional({ message: "Trips.toRequired" }),
        })
        .refine((input) => input.from <= input.to, {
          path: ["to"],
          message: "Trips.toBeforeFrom",
        }),
    )
    .mutation(async ({ ctx, input }) => {
      const [createdTrip] = await ctx.runAsUser((tx) =>
        tx
          .insert(trip)
          .values({
            ownerId: ctx.user.id,
            name: input.name,
            startDate: new Date(input.from),
            endDate: new Date(input.to),
          })
          .returning(),
      );

      return createdTrip;
    }),
  update: protectedProcedure
    .input(
      z
        .object({
          id: z.number().int().positive(),
          name: z.string().trim().min(1, { message: "Trips.nameRequired" }),
          from: z.iso.datetime().nonoptional({ message: "Trips.fromRequired" }),
          to: z.iso.datetime().nonoptional({ message: "Trips.toRequired" }),
        })
        .refine((input) => input.from <= input.to, {
          path: ["to"],
          message: "Trips.toBeforeFrom",
        }),
    )
    .mutation(async ({ ctx, input }) => {
      const [updatedTrip] = await ctx.runAsUser((tx) =>
        tx
          .update(trip)
          .set({
            name: input.name,
            startDate: new Date(input.from),
            endDate: new Date(input.to),
          })
          .where(eq(trip.id, input.id))
          .returning(),
      );

      return updatedTrip;
    }),
  delete: protectedProcedure
    .input(z.object({ id: z.number().positive() }))
    .mutation(async ({ ctx, input }) => {
      return await ctx.runAsUser((tx) =>
        tx.delete(trip).where(eq(trip.id, input.id)),
      );
    }),
};
