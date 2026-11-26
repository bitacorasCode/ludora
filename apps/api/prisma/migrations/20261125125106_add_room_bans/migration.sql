BEGIN;

CREATE TABLE "room_bans" (
    "id" UUID NOT NULL,
    "room_id" UUID NOT NULL,
    "user_id" UUID,
    "guest_credential_hash" TEXT,

    CONSTRAINT "room_bans_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "room_bans_identity_check" CHECK (
        ("user_id" IS NOT NULL AND "guest_credential_hash" IS NULL)
        OR ("user_id" IS NULL AND "guest_credential_hash" IS NOT NULL)
    )
);

CREATE INDEX "room_bans_user_id_idx" ON "room_bans"("user_id");
CREATE UNIQUE INDEX "room_bans_room_id_user_id_key" ON "room_bans"("room_id", "user_id");
CREATE UNIQUE INDEX "room_bans_room_id_guest_credential_hash_key" ON "room_bans"("room_id", "guest_credential_hash");

ALTER TABLE "room_bans" ADD CONSTRAINT "room_bans_room_id_fkey" FOREIGN KEY ("room_id") REFERENCES "rooms"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "room_bans" ADD CONSTRAINT "room_bans_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

COMMIT;
