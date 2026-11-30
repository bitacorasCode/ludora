ALTER TABLE "rooms" ADD COLUMN "closed_at" TIMESTAMP(3),
                    ADD COLUMN "close_reason" TEXT;

ALTER TABLE "room_matches" ADD COLUMN "finished_at" TIMESTAMP(3);

CREATE INDEX "rooms_closed_at_idx" ON "rooms"("closed_at");
