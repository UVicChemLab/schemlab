-- Bring deployed databases in line with the current Drizzle schema:
-- 1. question.organization_id was added to the schema (denormalized from the
--    question's set for orgAdmin permission checks) but never pushed to the
--    production database, which breaks every question query.
-- 2. organization_id on question/set/type/level is optional: users who do not
--    belong to an organization can still create sets, types, levels and
--    questions.
--
-- Every statement is idempotent so this file can be applied repeatedly.

--> statement-breakpoint
ALTER TABLE "question" ADD COLUMN IF NOT EXISTS "organization_id" integer;--> statement-breakpoint
DO $$
BEGIN
  ALTER TABLE "question"
    ADD CONSTRAINT "question_organization_id_organization_organization_id_fk"
    FOREIGN KEY ("organization_id")
    REFERENCES "organization"("organization_id")
    ON DELETE CASCADE;
EXCEPTION
  WHEN duplicate_object THEN NULL;
END $$;--> statement-breakpoint
UPDATE "question" AS q
SET "organization_id" = s."organization_id"
FROM "set" AS s
WHERE q."set_id" = s."set_id"
  AND q."organization_id" IS NULL;--> statement-breakpoint
ALTER TABLE "set" ALTER COLUMN "organization_id" DROP NOT NULL;--> statement-breakpoint
ALTER TABLE "type" ALTER COLUMN "organization_id" DROP NOT NULL;--> statement-breakpoint
ALTER TABLE "level" ALTER COLUMN "organization_id" DROP NOT NULL;
