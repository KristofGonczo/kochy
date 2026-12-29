CREATE TYPE "trip_detail_type" AS ENUM('NOTE');--> statement-breakpoint
CREATE TABLE "trip_detail" (
	"id" serial PRIMARY KEY,
	"trip_id" integer NOT NULL,
	"date" date,
	"type" "trip_detail_type" NOT NULL,
	"data" jsonb NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "trip_detail" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE INDEX "trip_detail_trip_id_idx" ON "trip_detail" ("trip_id");--> statement-breakpoint
ALTER TABLE "trip_detail" ADD CONSTRAINT "trip_detail_trip_id_trip_id_fkey" FOREIGN KEY ("trip_id") REFERENCES "trip"("id") ON DELETE CASCADE;--> statement-breakpoint
CREATE POLICY "trip_detail_owner_isolation" ON "trip_detail" AS PERMISSIVE FOR ALL TO "app_user" USING (EXISTS (
        SELECT 1 FROM "trip"
        WHERE "trip"."id" = "trip_detail"."trip_id"
          AND "trip"."owner_id" = current_setting('app.current_user_id', true)
      )) WITH CHECK (EXISTS (
        SELECT 1 FROM "trip"
        WHERE "trip"."id" = "trip_detail"."trip_id"
          AND "trip"."owner_id" = current_setting('app.current_user_id', true)
      ));
--> statement-breakpoint
CREATE FUNCTION public.validate_trip_detail_date() RETURNS trigger
LANGUAGE plpgsql
AS $$
DECLARE
	trip_start date;
	trip_end date;
BEGIN
	IF TG_OP = 'UPDATE' AND OLD.trip_id <> NEW.trip_id THEN
		PERFORM id
		FROM public.trip
		WHERE id IN (OLD.trip_id, NEW.trip_id)
		ORDER BY id
		FOR SHARE;
	ELSE
		PERFORM id
		FROM public.trip
		WHERE id = NEW.trip_id
		FOR SHARE;
	END IF;

	SELECT start_date, end_date
	INTO trip_start, trip_end
	FROM public.trip
	WHERE id = NEW.trip_id;

	IF NOT FOUND THEN
		RAISE EXCEPTION 'Trip % not found', NEW.trip_id
			USING ERRCODE = '23503';
	END IF;

	IF NEW.date IS NOT NULL
		AND (NEW.date < trip_start OR NEW.date > trip_end) THEN
		RAISE EXCEPTION
			'Trip detail date must be between % and % for trip %',
			trip_start, trip_end, NEW.trip_id
			USING ERRCODE = '23514';
	END IF;

	RETURN NEW;
END;
$$;
--> statement-breakpoint
CREATE TRIGGER "trip_detail_date_within_trip_range"
BEFORE INSERT OR UPDATE ON "trip_detail"
FOR EACH ROW
EXECUTE FUNCTION public.validate_trip_detail_date();
--> statement-breakpoint
CREATE FUNCTION public.validate_trip_date_range() RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
	IF (NEW.start_date, NEW.end_date)
		IS DISTINCT FROM (OLD.start_date, OLD.end_date)
		AND EXISTS (
			SELECT 1
			FROM public.trip_detail
			WHERE trip_id = NEW.id
				AND date IS NOT NULL
				AND (date < NEW.start_date OR date > NEW.end_date)
		) THEN
		RAISE EXCEPTION
			'Trip date range cannot exclude existing trip detail dates for trip %',
			NEW.id
			USING ERRCODE = '23514';
	END IF;

	RETURN NEW;
END;
$$;
--> statement-breakpoint
CREATE TRIGGER "trip_date_range_contains_details"
BEFORE UPDATE OF "start_date", "end_date" ON "trip"
FOR EACH ROW
EXECUTE FUNCTION public.validate_trip_date_range();