import { defineRelations, sql } from "drizzle-orm";
import {
  date,
  index,
  integer,
  jsonb,
  pgEnum,
  pgPolicy,
  pgRole,
  pgTable,
  serial,
  text,
  timestamp,
} from "drizzle-orm/pg-core";
import { user } from "./auth-schema";

export * from "./auth-schema";

export const appUser = pgRole("app_user", {
  createRole: false,
  createDb: false,
  inherit: true,
}).existing();

export const tripDetailType = pgEnum("trip_detail_type", ["NOTE"]);

export const trip = pgTable.withRLS(
  "trip",
  {
    id: serial("id").primaryKey(),
    ownerId: text("owner_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    name: text("name").notNull(),
    startDate: date("start_date", { mode: "string" }).notNull(),
    endDate: date("end_date", { mode: "string" }).notNull(),
    createdAt: timestamp("created_at").defaultNow().notNull(),
    updatedAt: timestamp("updated_at")
      .defaultNow()
      .$onUpdate(() => new Date())
      .notNull(),
  },
  (table) => [
    index("trip_owner_id_idx").on(table.ownerId),
    pgPolicy("trip_owner_isolation", {
      as: "permissive",
      for: "all",
      to: "app_user",
      using: sql`${table.ownerId} = current_setting('app.current_user_id', true)`,
      withCheck: sql`${table.ownerId} = current_setting('app.current_user_id', true)`,
    }),
  ],
);

export const tripDetail = pgTable.withRLS(
  "trip_detail",
  {
    id: serial("id").primaryKey(),
    tripId: integer("trip_id")
      .notNull()
      .references(() => trip.id, { onDelete: "cascade" }),
    startTime: timestamp("start_time", { mode: "string" }),
    endTime: timestamp("end_time", { mode: "string" }),
    type: tripDetailType("type").notNull(),
    title: text("title").notNull(),
    data: jsonb("data").notNull(),
    createdAt: timestamp("created_at").defaultNow().notNull(),
    updatedAt: timestamp("updated_at")
      .defaultNow()
      .$onUpdate(() => new Date())
      .notNull(),
  },
  (table) => [
    index("trip_detail_trip_id_idx").on(table.tripId),
    pgPolicy("trip_detail_owner_isolation", {
      as: "permissive",
      for: "all",
      to: "app_user",
      using: sql`EXISTS (
        SELECT 1 FROM ${trip}
        WHERE ${trip.id} = ${table.tripId}
          AND ${trip.ownerId} = current_setting('app.current_user_id', true)
      )`,
      withCheck: sql`EXISTS (
        SELECT 1 FROM ${trip}
        WHERE ${trip.id} = ${table.tripId}
          AND ${trip.ownerId} = current_setting('app.current_user_id', true)
      )`,
    }),
  ],
);

export const relations = defineRelations({ trip, tripDetail, user }, (r) => ({
  trip: {
    owner: r.one.user({
      from: r.trip.ownerId,
      to: r.user.id,
    }),
    details: r.many.tripDetail({
      from: r.trip.id,
      to: r.tripDetail.tripId,
    }),
  },
  tripDetail: {
    trip: r.one.trip({
      from: r.tripDetail.tripId,
      to: r.trip.id,
    }),
  },
}));
