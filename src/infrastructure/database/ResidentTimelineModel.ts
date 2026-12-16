
import {
  ResidentTimelineEvent,
} from "../../domain/entities/ResidentTimelineEvent.js";

export interface ResidentTimelineDatabaseRecord {
  id: string;
  resident_id: string;
  related_record_id: string | null;
  event_type: string;
  actor_type: string;
  actor_reference: string;
  visibility: string;
  description: string;
  metadata: Record<string, unknown>;
  occurred_at: Date;
  recorded_at: Date;
}

export interface ResidentTimelineInsertRecord {
  id: string;
  resident_id: string;
  related_record_id: string | null;
  event_type: string;
  actor_type: string;
  actor_reference: string;
  visibility: string;
  description: string;
  metadata: Record<string, unknown>;
  occurred_at: Date;
  recorded_at: Date;
}

export class ResidentTimelineModel {
  static readonly TABLE_NAME = "resident_timeline_events";

  static readonly MAX_DESCRIPTION_LENGTH = 2000;

  static readonly MAX_METADATA_SIZE = 8192;

  static toInsertRecord(
    event: ResidentTimelineEvent
  ): ResidentTimelineInsertRecord {
    this.validate(event);

    return {
      id: event.id,
      resident_id: event.residentId,
      related_record_id: event.relatedRecordId ?? null,
      event_type: event.eventType,
      actor_type: event.actorType,
      actor_reference: event.actorReference,
      visibility: event.visibility,
      description: event.description,
      metadata: this.sanitizeMetadata(event.metadata),
      occurred_at: event.occurredAt,
      recorded_at: event.recordedAt,
    };
  }

  static toDomain(
    record: ResidentTimelineDatabaseRecord
  ): ResidentTimelineEvent {
    this.validateRecord(record);

    return new ResidentTimelineEvent({
      id: record.id,
      residentId: record.resident_id,
      relatedRecordId: record.related_record_id ?? undefined,
      eventType: record.event_type,
      actorType: record.actor_type,
      actorReference: record.actor_reference,
      visibility: record.visibility,
      description: record.description,
      metadata: this.sanitizeMetadata(record.metadata),
      occurredAt: record.occurred_at,
      recordedAt: record.recorded_at,
    });
  }

  static validate(
    event: ResidentTimelineEvent
  ): void {
    if (!event.id || !event.residentId) {
      throw new Error(
        "Timeline event and resident identifiers are required."
      );
    }

    if (!event.eventType?.trim()) {
      throw new Error("Timeline event type is required.");
    }

    if (!event.description?.trim()) {
      throw new Error("Timeline event description is required.");
    }

    if (
      event.description.length >
      this.MAX_DESCRIPTION_LENGTH
    ) {
      throw new Error(
        "Timeline event description exceeds the allowed length."
      );
    }

    if (
      Number.isNaN(event.occurredAt.getTime()) ||
      Number.isNaN(event.recordedAt.getTime())
    ) {
      throw new Error("Timeline event dates must be valid.");
    }

    const metadataSize = Buffer.byteLength(
      JSON.stringify(event.metadata ?? {}),
      "utf8"
    );

    if (metadataSize > this.MAX_METADATA_SIZE) {
      throw new Error(
        "Timeline event metadata exceeds the allowed size."
      );
    }
  }

  static validateRecord(
    record: ResidentTimelineDatabaseRecord
  ): void {
    if (!record.id || !record.resident_id) {
      throw new Error(
        "Database record is missing required identifiers."
      );
    }

    if (
      !(record.occurred_at instanceof Date) ||
      Number.isNaN(record.occurred_at.getTime())
    ) {
      throw new Error(
        "Database record contains an invalid occurrence date."
      );
    }

    if (
      !(record.recorded_at instanceof Date) ||
      Number.isNaN(record.recorded_at.getTime())
    ) {
      throw new Error(
        "Database record contains an invalid recording date."
      );
    }

    if (!record.description?.trim()) {
      throw new Error(
        "Database record description is required."
      );
    }
  }

  private static sanitizeMetadata(
    metadata: Record<string, unknown>
  ): Record<string, unknown> {
    const allowedKeys = new Set([
      "status",
      "category",
      "referenceNumber",
      "documentType",
      "serviceCategory",
      "actionRequired",
      "deadlineDate",
    ]);

    const sanitized: Record<string, unknown> = {};

    for (const [key, value] of Object.entries(metadata ?? {})) {
      if (!allowedKeys.has(key)) {
        continue;
      }

      if (
        value === null ||
        typeof value === "string" ||
        typeof value === "number" ||
        typeof value === "boolean"
      ) {
        sanitized[key] = value;
      }
    }

    return sanitized;
  }
}
