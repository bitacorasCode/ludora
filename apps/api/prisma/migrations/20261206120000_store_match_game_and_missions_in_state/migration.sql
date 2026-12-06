-- Missions now live in each match's state, next to the other hidden information.
DROP TABLE "room_match_missions";

-- Each match records which game it belongs to and when it started.
ALTER TABLE "room_matches" ADD COLUMN "game_id" TEXT NOT NULL,
                           ADD COLUMN "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP;
