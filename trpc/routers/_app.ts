import { createTRPCRouter } from "../init";
import { tripDetailsRouter } from "./tripDetails";
import { tripsRouter } from "./trips";

export const appRouter = createTRPCRouter({
  trips: tripsRouter,
  tripDetails: tripDetailsRouter,
});

export type AppRouter = typeof appRouter;
