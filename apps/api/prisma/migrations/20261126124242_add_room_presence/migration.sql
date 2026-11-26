BEGIN;

ALTER TABLE "rooms"
    ADD COLUMN "last_active_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP;

ALTER TABLE "room_members"
    ADD COLUMN "last_seen_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP;

CREATE INDEX "rooms_last_active_at_idx" ON "rooms"("last_active_at");

COMMIT;
