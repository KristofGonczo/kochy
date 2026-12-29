ALTER TABLE "trip_detail" ADD COLUMN "start_time" timestamp;--> statement-breakpoint
ALTER TABLE "trip_detail" ADD COLUMN "end_time" timestamp;--> statement-breakpoint
ALTER TABLE "trip_detail" ADD COLUMN "title" text NOT NULL;--> statement-breakpoint
ALTER TABLE "trip_detail" DROP COLUMN "date";