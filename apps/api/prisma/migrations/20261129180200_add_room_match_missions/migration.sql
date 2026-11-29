CREATE TABLE "room_match_missions" (
    "match_id" UUID NOT NULL,
    "member_id" UUID NOT NULL,
    "objective" JSONB NOT NULL,

    CONSTRAINT "room_match_missions_pkey" PRIMARY KEY ("match_id", "member_id"),
    CONSTRAINT "room_match_missions_match_id_fkey" FOREIGN KEY ("match_id") REFERENCES "room_matches"("id") ON DELETE CASCADE ON UPDATE CASCADE
);
