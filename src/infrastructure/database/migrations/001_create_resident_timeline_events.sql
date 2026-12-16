
BEGIN;

CREATE EXTENSION IF NOT EXISTS pgcrypto;

CREATE TABLE IF NOT EXISTS resident_timeline_events (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

    resident_id UUID NOT NULL,

    related_record_id UUID,

    event_type VARCHAR(100) NOT NULL,

    actor_type VARCHAR(40) NOT NULL,

    actor_reference VARCHAR(150) NOT NULL,

    visibility VARCHAR(30) NOT NULL DEFAULT 'resident',

    description VARCHAR(2000) NOT NULL,

    metadata JSONB NOT NULL DEFAULT '{}'::jsonb,

    occurred_at TIMESTAMPTZ NOT NULL,

    recorded_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    CONSTRAINT resident_timeline_event_type_check
        CHECK (
            event_type IN (
                'case_created',
                'case_updated',
                'status_changed',
                'document_uploaded',
                'document_reviewed',
                'appeal_submitted',
                'appeal_acknowledged',
                'hearing_scheduled',
                'complaint_submitted',
                'complaint_acknowledged',
                'resolution_proposed',
                'resolution_updated',
                'resolution_completed',
                'notification_sent',
                'service_referral',
                'consent_granted',
                'consent_withdrawn',
                'other'
            )
        ),

    CONSTRAINT resident_timeline_actor_type_check
        CHECK (
            actor_type IN (
                'resident',
                'staff',
                'agency',
                'system',
                'provider'
            )
        ),

    CONSTRAINT resident_timeline_visibility_check
        CHECK (
            visibility IN (
                'resident',
                'authorized_staff',
                'internal_only'
            )
        ),

    CONSTRAINT resident_timeline_description_check
        CHECK (LENGTH(TRIM(description)) > 0),

    CONSTRAINT resident_timeline_metadata_object_check
        CHECK (jsonb_typeof(metadata) = 'object'),

    CONSTRAINT resident_timeline_metadata_size_check
        CHECK (pg_column_size(metadata) <= 8192),

    CONSTRAINT resident_timeline_recorded_date_check
        CHECK (recorded_at >= occurred_at - INTERVAL '365 days')
);

CREATE INDEX IF NOT EXISTS idx_timeline_resident_occurred
    ON resident_timeline_events (
        resident_id,
        occurred_at DESC,
        id
    );

CREATE INDEX IF NOT EXISTS idx_timeline_related_record
    ON resident_timeline_events (
        related_record_id,
        occurred_at DESC
    )
    WHERE related_record_id IS NOT NULL;

CREATE INDEX IF NOT EXISTS idx_timeline_resident_event_type
    ON resident_timeline_events (
        resident_id,
        event_type,
        occurred_at DESC
    );

CREATE INDEX IF NOT EXISTS idx_timeline_resident_visibility
    ON resident_timeline_events (
        resident_id,
        visibility,
        occurred_at DESC
    );

CREATE INDEX IF NOT EXISTS idx_timeline_metadata_gin
    ON resident_timeline_events
    USING GIN (metadata);

CREATE OR REPLACE FUNCTION prevent_timeline_event_mutation()
RETURNS TRIGGER AS $$
BEGIN
    RAISE EXCEPTION
        'Resident timeline events are immutable. Create a new event instead.';
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS
    resident_timeline_no_update
    ON resident_timeline_events;

CREATE TRIGGER resident_timeline_no_update
BEFORE UPDATE ON resident_timeline_events
FOR EACH ROW
EXECUTE FUNCTION prevent_timeline_event_mutation();

DROP TRIGGER IF EXISTS
    resident_timeline_no_delete
    ON resident_timeline_events;

CREATE TRIGGER resident_timeline_no_delete
BEFORE DELETE ON resident_timeline_events
FOR EACH ROW
EXECUTE FUNCTION prevent_timeline_event_mutation();

COMMIT;
