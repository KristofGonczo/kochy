import { trip } from "@/db/schema";
import { TRPCError } from "@trpc/server";
import { desc, eq } from "drizzle-orm";
import { InferSelectModel } from "drizzle-orm/table";
import { z } from "zod";
import { protectedProcedure } from "../init";

const tripIdSchema = z
  .number({ message: "Trips.invalidId" })
  .int({ message: "Trips.invalidId" })
  .positive({ message: "Trips.invalidId" });

const tripNameSchema = z
  .string({ message: "Trips.nameRequired" })
  .trim()
  .min(1, { message: "Trips.nameRequired" });

const tripStartDateSchema = z
  .iso.date({ message: "Trips.invalidStartDate" })
  .nonoptional({ message: "Trips.fromRequired" });

const tripEndDateSchema = z
  .iso.date({ message: "Trips.invalidEndDate" })
  .nonoptional({ message: "Trips.toRequired" });

export const tripsRouter = {
  get: protectedProcedure
    .input(
      z.object({ id: tripIdSchema }, { message: "Trips.invalidInput" }),
    )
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
        .object(
          {
            name: tripNameSchema,
            from: tripStartDateSchema,
            to: tripEndDateSchema,
          },
          { message: "Trips.invalidInput" },
        )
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
        .object(
          {
            id: tripIdSchema,
            name: tripNameSchema,
            from: tripStartDateSchema,
            to: tripEndDateSchema,
          },
          { message: "Trips.invalidInput" },
        )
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
    .input(
      z.object({ id: tripIdSchema }, { message: "Trips.invalidInput" }),
    )
    .mutation(async ({ ctx, input }) => {
      return await ctx.runAsUser((tx) =>
        tx.delete(trip).where(eq(trip.id, input.id)),
      );
    }),
};
