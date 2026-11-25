BEGIN;

CREATE TABLE "rate_limit_buckets" (
    "key" TEXT NOT NULL PRIMARY KEY,
    "hit_expires_at" TIMESTAMPTZ(3)[] NOT NULL,
    "blocked_until" TIMESTAMPTZ(3),
    "expires_at" TIMESTAMPTZ(3) NOT NULL
);

CREATE INDEX "rate_limit_buckets_expires_at_idx" ON "rate_limit_buckets"("expires_at");

CREATE FUNCTION increment_rate_limit_bucket(
    bucket_key TEXT,
    window_ms INTEGER,
    hit_limit INTEGER,
    block_ms INTEGER
)
RETURNS TABLE (total_hits INTEGER, reset_seconds INTEGER, is_blocked BOOLEAN, retry_seconds INTEGER)
LANGUAGE plpgsql
AS $$
DECLARE
    bucket rate_limit_buckets%ROWTYPE;
    request_time TIMESTAMPTZ;
    hit_deadline TIMESTAMPTZ;
    block_deadline TIMESTAMPTZ;
    live_hits TIMESTAMPTZ[];
    hit_count INTEGER;
BEGIN
    -- Serialize updates to a key across API replicas, including concurrent first hits.
    LOOP
        SELECT * INTO bucket
        FROM rate_limit_buckets
        WHERE key = bucket_key
        FOR UPDATE;
        EXIT WHEN FOUND;

        INSERT INTO rate_limit_buckets (key, hit_expires_at, expires_at)
        VALUES (bucket_key, ARRAY[]::TIMESTAMPTZ[], clock_timestamp())
        ON CONFLICT (key) DO NOTHING;
    END LOOP;

    -- Read the clock after acquiring the row lock so waiting does not extend a block.
    request_time := clock_timestamp();
    IF bucket.blocked_until > request_time THEN
        block_deadline := bucket.blocked_until;
    END IF;

    live_hits := ARRAY(
        SELECT hit.expires
        FROM unnest(bucket.hit_expires_at) AS hit(expires)
        WHERE hit.expires > request_time
            AND (bucket.blocked_until IS NULL OR block_deadline IS NOT NULL)
        ORDER BY hit.expires
    );
    hit_count := cardinality(live_hits);

    IF block_deadline IS NULL THEN
        hit_deadline := request_time + window_ms * INTERVAL '1 millisecond';

        IF block_ms <= 0 AND hit_count >= hit_limit THEN
            block_deadline := COALESCE(live_hits[1], hit_deadline);
            hit_count := hit_count + 1;
        ELSE
            live_hits := array_append(live_hits, hit_deadline);
            hit_count := hit_count + 1;
            IF hit_count > hit_limit THEN
                block_deadline := request_time + block_ms * INTERVAL '1 millisecond';
            END IF;

            UPDATE rate_limit_buckets
            SET hit_expires_at = live_hits,
                blocked_until = block_deadline,
                expires_at = GREATEST(bucket.expires_at, hit_deadline, block_deadline)
            WHERE key = bucket_key;
        END IF;
    END IF;

    RETURN QUERY SELECT
        hit_count,
        COALESCE(CEIL(EXTRACT(EPOCH FROM (LEAST(live_hits[1], hit_deadline) - request_time))), 0)::INTEGER,
        block_deadline IS NOT NULL,
        COALESCE(CEIL(EXTRACT(EPOCH FROM (block_deadline - request_time))), 0)::INTEGER;
END;
$$;

COMMIT;
