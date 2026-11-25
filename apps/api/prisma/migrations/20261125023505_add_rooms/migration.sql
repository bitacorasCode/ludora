BEGIN;

CREATE TABLE "rooms" (
    "id" UUID NOT NULL,
    "host_id" UUID NOT NULL,
    "capacity" INTEGER NOT NULL DEFAULT 6,
    "invite_code" TEXT NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "rooms_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "rooms_capacity_range_check" CHECK ("capacity" BETWEEN 2 AND 8)
);

CREATE TABLE "room_members" (
    "id" UUID NOT NULL,
    "room_id" UUID NOT NULL,
    "user_id" UUID,
    "guest_name" TEXT,
    "guest_credential_hash" TEXT,
    "joined_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "room_members_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "room_members_identity_check" CHECK (
        ("user_id" IS NOT NULL AND "guest_name" IS NULL AND "guest_credential_hash" IS NULL)
        OR ("user_id" IS NULL AND "guest_name" IS NOT NULL AND "guest_credential_hash" IS NOT NULL)
    )
);

CREATE UNIQUE INDEX "rooms_invite_code_key" ON "rooms"("invite_code");
CREATE INDEX "rooms_host_id_idx" ON "rooms"("host_id");
CREATE INDEX "room_members_user_id_idx" ON "room_members"("user_id");
CREATE UNIQUE INDEX "room_members_room_id_user_id_key" ON "room_members"("room_id", "user_id");
CREATE UNIQUE INDEX "room_members_room_id_guest_credential_hash_key" ON "room_members"("room_id", "guest_credential_hash");

ALTER TABLE "rooms" ADD CONSTRAINT "rooms_host_id_fkey" FOREIGN KEY ("host_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "room_members" ADD CONSTRAINT "room_members_room_id_fkey" FOREIGN KEY ("room_id") REFERENCES "rooms"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "room_members" ADD CONSTRAINT "room_members_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

COMMIT;
