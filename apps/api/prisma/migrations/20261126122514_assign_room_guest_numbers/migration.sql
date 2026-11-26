BEGIN;

ALTER TABLE "room_members" ADD COLUMN "guest_number" INTEGER;

WITH "numbered_guests" AS (
    SELECT "id",
           (ROW_NUMBER() OVER (PARTITION BY "room_id" ORDER BY "joined_at", "id"))::INTEGER AS "guest_number"
    FROM "room_members"
    WHERE "guest_credential_hash" IS NOT NULL
)
UPDATE "room_members"
SET "guest_number" = "numbered_guests"."guest_number"
FROM "numbered_guests"
WHERE "room_members"."id" = "numbered_guests"."id";

ALTER TABLE "room_members" DROP CONSTRAINT "room_members_identity_check";
ALTER TABLE "room_members" ADD CONSTRAINT "room_members_identity_check" CHECK (
    ("user_id" IS NOT NULL AND "guest_name" IS NULL AND "guest_credential_hash" IS NULL AND "guest_number" IS NULL)
    OR ("user_id" IS NULL AND "guest_credential_hash" IS NOT NULL AND "guest_number" IS NOT NULL AND "guest_number" > 0)
);

CREATE UNIQUE INDEX "room_members_room_id_guest_number_key" ON "room_members"("room_id", "guest_number");

COMMIT;
