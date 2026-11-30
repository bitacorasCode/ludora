-- Each game stores its complete match state here, not only the opening.
ALTER TABLE "room_matches" RENAME COLUMN "opening" TO "state";
