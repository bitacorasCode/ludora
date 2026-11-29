BEGIN;

ALTER TABLE "room_members" DROP CONSTRAINT "room_members_identity_check";

ALTER TABLE "room_members" DROP COLUMN "guest_name";

ALTER TABLE "room_members" ADD CONSTRAINT "room_members_identity_check" CHECK (
    ("user_id" IS NOT NULL AND "guest_credential_hash" IS NULL AND "guest_number" IS NULL)
    OR ("user_id" IS NULL AND "guest_credential_hash" IS NOT NULL AND "guest_number" IS NOT NULL AND "guest_number" > 0)
);

COMMIT;
