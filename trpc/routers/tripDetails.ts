import { tripDetail, tripDetailType } from "@/db/schema";
import { TRPCError } from "@trpc/server";
import { eq } from "drizzle-orm";
import { InferSelectModel } from "drizzle-orm/table";
import { DatabaseError } from "pg";
import { z } from "zod";
import { protectedProcedure } from "../init";

type TripDetail = InferSelectModel<typeof tripDetail>;
type TripDetailType = (typeof tripDetailType.enumValues)[number];

const throwTripDetailDatabaseError = (error: unknown): never => {
  const errorCode = error instanceof DatabaseError ? error.code : undefined;

  if (errorCode === "23514") {
    throw new TRPCError({
      code: "BAD_REQUEST",
      message: "TripDetails.dateOutOfRange",
      cause: error,
    });
  }

  if (errorCode === "23503") {
    throw new TRPCError({
      code: "NOT_FOUND",
      message: "TripDetails.tripNotFound",
      cause: error,
    });
  }

  throw error;
};

const tripDetailDataSchemas = {
  NOTE: z.object({ text: z.string() }),
} satisfies Record<TripDetailType, z.ZodType>;

const validateDetailData = <T extends { type: TripDetailType; data: unknown }>(
  input: T,
  ctx: z.RefinementCtx,
) => {
  const result = tripDetailDataSchemas[input.type].safeParse(input.data);

  if (!result.success) {
    result.error.issues.forEach((issue) =>
      ctx.addIssue({ ...issue, path: ["data", ...issue.path] }),
    );
    return z.NEVER;
  }

  return { ...input, data: result.data };
};

const validateDetailInput = <
  T extends { type: TripDetailType; data: unknown; startTime?: string | null; endTime?: string | null },
>(
  input: T,
  ctx: z.RefinementCtx,
) => {
  if (
    input.startTime &&
    input.endTime &&
    input.endTime < input.startTime
  ) {
    ctx.addIssue({
      code: "custom",
      path: ["endTime"],
      message: "TripDetails.endBeforeStart",
    });
  }

  return validateDetailData(input, ctx);
};

const detailInputShape = {
  tripId: z.number().int().positive(),
  startTime: z.iso.datetime({ local: true }).nullable().optional(),
  endTime: z.iso.datetime({ local: true }).nullable().optional(),
  type: z.enum(tripDetailType.enumValues),
  data: z.json(),
};

const detailInput = z
  .object(detailInputShape)
  .transform(validateDetailInput);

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
        const scheduledTime = detail.startTime ?? detail.endTime;

        if (!scheduledTime) {
          undated.push(detail);
        } else {
          const date = scheduledTime.slice(0, 10);
          (byDate[date] ??= []).push(detail);
        }
      });

      return { byDate, undated };
    }),
  create: protectedProcedure
    .input(detailInput)
    .mutation(async ({ ctx, input }) =>
      ctx.runAsUser(async (tx) => {
        try {
          const [createdDetail] = await tx
            .insert(tripDetail)
            .values(input)
            .returning();

          return createdDetail;
        } catch (error) {
          throwTripDetailDatabaseError(error);
        }
      }),
    ),
  update: protectedProcedure
    .input(
      z
        .object({ ...detailInputShape, id: z.number().int().positive() })
        .transform(validateDetailInput),
    )
    .mutation(async ({ ctx, input }) =>
      ctx.runAsUser(async (tx) => {
        const { id, ...values } = input;

        try {
          const [updatedDetail] = await tx
            .update(tripDetail)
            .set(values)
            .where(eq(tripDetail.id, id))
            .returning();

          if (!updatedDetail) {
            throw new TRPCError({ code: "NOT_FOUND" });
          }

          return updatedDetail;
        } catch (error) {
          throwTripDetailDatabaseError(error);
        }
      }),
    ),
  delete: protectedProcedure
    .input(z.object({ id: z.number().positive() }))
    .mutation(async ({ ctx, input }) =>
      ctx.runAsUser((tx) =>
        tx.delete(tripDetail).where(eq(tripDetail.id, input.id)),
      ),
    ),
};
