import { trip } from "@/db/schema";
import { TRPCError } from "@trpc/server";
import { desc, eq } from "drizzle-orm";
import { InferSelectModel } from "drizzle-orm/table";
import { z } from "zod";
import { protectedProcedure } from "../init";

export const tripsRouter = {
  get: protectedProcedure
    .input(z.object({ id: z.number().int().positive() }))
    .query(
      async ({ ctx, input }): Promise<InferSelectModel<typeof trip>> => {
        const [foundTrip] = await ctx.runAsUser((tx) =>
          tx.select().from(trip).where(eq(trip.id, input.id)).limit(1),
        );

        if (!foundTrip) {
          throw new TRPCError({ code: "NOT_FOUND" });
        }
        return foundTrip;
      },
    ),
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
          from: z.iso.date().nonoptional({ message: "Trips.fromRequired" }),
          to: z.iso.date().nonoptional({ message: "Trips.toRequired" }),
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
            startDate: input.from,
            endDate: input.to,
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
          from: z.iso.date().nonoptional({ message: "Trips.fromRequired" }),
          to: z.iso.date().nonoptional({ message: "Trips.toRequired" }),
        })
        .refine((input) => input.from <= input.to, {
          path: ["to"],
          message: "Trips.toBeforeFrom",
        }),
    )
    .mutation(async ({ ctx, input }) =>
      ctx.runAsUser(async (tx) => {
        try {
          const [updatedTrip] = await tx
            .update(trip)
            .set({
              name: input.name,
              startDate: input.from,
              endDate: input.to,
            })
            .where(eq(trip.id, input.id))
            .returning();

          return updatedTrip;
        } catch (error) {
          const errorCode =
            typeof error === "object" && error !== null && "code" in error
              ? error.code
              : undefined;

          if (errorCode === "23514") {
            throw new TRPCError({
              code: "BAD_REQUEST",
              message: "Trips.dateRangeConflictsWithItems",
              cause: error,
            });
          }

          throw error;
        }
      }),
    ),
  delete: protectedProcedure
    .input(z.object({ id: z.number().positive() }))
    .mutation(async ({ ctx, input }) => {
      return await ctx.runAsUser((tx) =>
        tx.delete(trip).where(eq(trip.id, input.id)),
      );
    }),
};
