CREATE TABLE "room_matches" (
    "id" UUID NOT NULL,
    "room_id" UUID NOT NULL,
    "opening" JSONB NOT NULL,

    CONSTRAINT "room_matches_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "room_matches_room_id_fkey" FOREIGN KEY ("room_id") REFERENCES "rooms"("id") ON DELETE CASCADE ON UPDATE CASCADE
);

CREATE INDEX "room_matches_room_id_idx" ON "room_matches"("room_id");
