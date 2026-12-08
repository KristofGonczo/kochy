import { tripDetailType } from "@/db/schema";
import { z } from "zod";
import { protectedProcedure } from "../init";

const detailInput = z.object({
  tripId: z.number().int().positive(),
  date: z.iso.date().nullable().optional(),
  type: z.enum(tripDetailType.enumValues),
  data: z.json(),
});

export const tripDetailsRouter = {
  list: protectedProcedure
    .input(z.object({ tripId: z.number().int().positive() }))
    .query(({ input }) => {
      console.log(input);
    }),
  create: protectedProcedure.input(detailInput).mutation(({ input }) => {
    console.log(input);
  }),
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
