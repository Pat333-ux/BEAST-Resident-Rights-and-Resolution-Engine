
import {
  ResidentTimelineEvent,
  ResidentTimelineEventJSON
} from "../entities/ResidentTimelineEvent.js";

export interface ResidentTimelineQuery {
  residentId: string;

  eventTypes?: string[];
  relatedRecordId?: string;

  fromDate?: Date;
  toDate?: Date;

  limit?: number;
  offset?: number;

  includeAuthorizedStaffEvents?: boolean;
}

export interface ResidentTimelinePage {
  events: ResidentTimelineEvent[];
  total: number;
  limit: number;
  offset: number;
  hasMore: boolean;
}

export interface ResidentTimelineRepository {
  /**
   * Save a new immutable timeline event.
   * Existing event IDs must never be overwritten.
   */
  create(
    event: ResidentTimelineEvent
  ): Promise<ResidentTimelineEvent>;

  /**
   * Retrieve one event by its unique identifier.
   */
  findById(
    eventId: string
  ): Promise<ResidentTimelineEvent | null>;

  /**
   * Retrieve timeline events belonging to one resident.
   */
  findByResident(
    query: ResidentTimelineQuery
  ): Promise<ResidentTimelinePage>;

  /**
   * Retrieve events connected to a case, appeal,
   * complaint, resolution, or document.
   */
  findByRelatedRecord(
    residentId: string,
    recordId: string
  ): Promise<ResidentTimelineEvent[]>;

  /**
   * Determine whether an event ID already exists.
   */
  exists(
    eventId: string
  ): Promise<boolean>;

  /**
   * Count events belonging to a resident.
   */
  countByResident(
    residentId: string
  ): Promise<number>;
}

/**
 * Shared query validation for repository implementations.
 */
export function validateTimelineQuery(
  query: ResidentTimelineQuery
): void {
  if (!query.residentId?.trim()) {
    throw new Error("A resident ID is required.");
  }

  if (
    query.limit !== undefined &&
    (!Number.isInteger(query.limit) ||
      query.limit < 1 ||
      query.limit > 100)
  ) {
    throw new Error("Timeline limit must be between 1 and 100.");
  }

  if (
    query.offset !== undefined &&
    (!Number.isInteger(query.offset) || query.offset < 0)
  ) {
    throw new Error("Timeline offset cannot be negative.");
  }

  if (
    query.fromDate &&
    Number.isNaN(query.fromDate.getTime())
  ) {
    throw new Error("Invalid timeline start date.");
  }

  if (
    query.toDate &&
    Number.isNaN(query.toDate.getTime())
  ) {
    throw new Error("Invalid timeline end date.");
  }

  if (
    query.fromDate &&
    query.toDate &&
    query.fromDate.getTime() > query.toDate.getTime()
  ) {
    throw new Error("Timeline start date cannot follow end date.");
  }

  if (
    query.relatedRecordId !== undefined &&
    !query.relatedRecordId.trim()
  ) {
    throw new Error("Related record ID cannot be empty.");
  }
}

/**
 * Convert stored timeline records into domain entities.
 * Database adapters should validate stored records before
 * passing them into this function.
 */
export function hydrateTimelineEvent(
  record: ResidentTimelineEventJSON
): ResidentTimelineEvent {
  return new ResidentTimelineEvent({
    ...record,
    occurredAt: new Date(record.occurredAt),
    recordedAt: new Date(record.recordedAt)
  });
}
