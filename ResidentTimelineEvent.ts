
export type ResidentTimelineEventType =
  | "case_created"
  | "case_updated"
  | "status_changed"
  | "document_uploaded"
  | "document_reviewed"
  | "appeal_submitted"
  | "appeal_acknowledged"
  | "hearing_scheduled"
  | "complaint_submitted"
  | "complaint_acknowledged"
  | "resolution_proposed"
  | "resolution_updated"
  | "resolution_completed"
  | "notification_sent"
  | "service_referral"
  | "consent_granted"
  | "consent_withdrawn"
  | "other";

export type TimelineVisibility =
  | "resident"
  | "authorized_staff"
  | "internal_only";

export type TimelineActorType =
  | "resident"
  | "staff"
  | "agency"
  | "system"
  | "provider";

export type TimelineMetadataValue =
  | string
  | number
  | boolean
  | null;

export interface ResidentTimelineEventProps {
  id: string;
  residentId: string;

  eventType: ResidentTimelineEventType;
  title: string;
  description: string;

  occurredAt: Date;
  recordedAt?: Date;

  sourceSystem: string;
  sourceRecordId?: string;

  relatedCaseId?: string;
  relatedAppealId?: string;
  relatedComplaintId?: string;
  relatedResolutionId?: string;
  relatedDocumentId?: string;

  actorType: TimelineActorType;
  actorReference?: string;

  visibility: TimelineVisibility;

  metadata?: Record<string, TimelineMetadataValue>;
}

export interface ResidentTimelineEventJSON {
  id: string;
  residentId: string;
  eventType: ResidentTimelineEventType;
  title: string;
  description: string;
  occurredAt: string;
  recordedAt: string;
  sourceSystem: string;
  sourceRecordId?: string;
  relatedCaseId?: string;
  relatedAppealId?: string;
  relatedComplaintId?: string;
  relatedResolutionId?: string;
  relatedDocumentId?: string;
  actorType: TimelineActorType;
  actorReference?: string;
  visibility: TimelineVisibility;
  metadata: Record<string, TimelineMetadataValue>;
}

const EVENT_TYPES: ResidentTimelineEventType[] = [
  "case_created",
  "case_updated",
  "status_changed",
  "document_uploaded",
  "document_reviewed",
  "appeal_submitted",
  "appeal_acknowledged",
  "hearing_scheduled",
  "complaint_submitted",
  "complaint_acknowledged",
  "resolution_proposed",
  "resolution_updated",
  "resolution_completed",
  "notification_sent",
  "service_referral",
  "consent_granted",
  "consent_withdrawn",
  "other"
];

const VISIBILITIES: TimelineVisibility[] = [
  "resident",
  "authorized_staff",
  "internal_only"
];

const ACTOR_TYPES: TimelineActorType[] = [
  "resident",
  "staff",
  "agency",
  "system",
  "provider"
];

function requireText(
  value: string,
  field: string,
  maximumLength: number
): string {
  if (
    typeof value !== "string" ||
    value.trim().length === 0 ||
    value.length > maximumLength
  ) {
    throw new Error(
      `${field} must be a non-empty string no longer than ${maximumLength} characters.`
    );
  }

  return value.trim();
}

function validateDate(value: Date, field: string): Date {
  if (!(value instanceof Date) || Number.isNaN(value.getTime())) {
    throw new Error(`${field} must be a valid date.`);
  }

  return new Date(value.getTime());
}

function cloneMetadata(
  metadata?: Record<string, TimelineMetadataValue>
): Record<string, TimelineMetadataValue> {
  if (!metadata) {
    return {};
  }

  const entries = Object.entries(metadata);

  if (entries.length > 30) {
    throw new Error("Timeline metadata cannot contain more than 30 entries.");
  }

  const result: Record<string, TimelineMetadataValue> = {};

  for (const [key, value] of entries) {
    requireText(key, "Metadata key", 80);

    if (
      typeof value !== "string" &&
      typeof value !== "number" &&
      typeof value !== "boolean" &&
      value !== null
    ) {
      throw new Error(
        `Metadata value for "${key}" must be a primitive JSON value.`
      );
    }

    if (typeof value === "string" && value.length > 500) {
      throw new Error(
        `Metadata value for "${key}" exceeds 500 characters.`
      );
    }

    if (typeof value === "number" && !Number.isFinite(value)) {
      throw new Error(
        `Metadata value for "${key}" must be a finite number.`
      );
    }

    result[key] = value;
  }

  return result;
}

/**
 * Immutable chronological event associated with a resident.
 *
 * Events are append-only. Corrections should create a new event
 * referencing the original source record rather than modifying history.
 */
export class ResidentTimelineEvent {
  private readonly props: ResidentTimelineEventProps;

  constructor(props: ResidentTimelineEventProps) {
    if (!props || typeof props !== "object") {
      throw new Error("Timeline event properties are required.");
    }

    if (!EVENT_TYPES.includes(props.eventType)) {
      throw new Error("Invalid timeline event type.");
    }

    if (!VISIBILITIES.includes(props.visibility)) {
      throw new Error("Invalid timeline visibility.");
    }

    if (!ACTOR_TYPES.includes(props.actorType)) {
      throw new Error("Invalid timeline actor type.");
    }

    const occurredAt = validateDate(
      props.occurredAt,
      "occurredAt"
    );

    const recordedAt = validateDate(
      props.recordedAt ?? new Date(),
      "recordedAt"
    );

    if (recordedAt.getTime() < occurredAt.getTime()) {
      throw new Error(
        "recordedAt cannot be earlier than occurredAt."
      );
    }

    this.props = {
      id: requireText(props.id, "id", 128),
      residentId: requireText(props.residentId, "residentId", 128),

      eventType: props.eventType,
      title: requireText(props.title, "title", 160),
      description: requireText(props.description, "description", 2000),

      occurredAt,
      recordedAt,

      sourceSystem: requireText(
        props.sourceSystem,
        "sourceSystem",
        120
      ),

      sourceRecordId: props.sourceRecordId
        ? requireText(props.sourceRecordId, "sourceRecordId", 128)
        : undefined,

      relatedCaseId: props.relatedCaseId
        ? requireText(props.relatedCaseId, "relatedCaseId", 128)
        : undefined,

      relatedAppealId: props.relatedAppealId
        ? requireText(props.relatedAppealId, "relatedAppealId", 128)
        : undefined,

      relatedComplaintId: props.relatedComplaintId
        ? requireText(props.relatedComplaintId, "relatedComplaintId", 128)
        : undefined,

      relatedResolutionId: props.relatedResolutionId
        ? requireText(props.relatedResolutionId, "relatedResolutionId", 128)
        : undefined,

      relatedDocumentId: props.relatedDocumentId
        ? requireText(props.relatedDocumentId, "relatedDocumentId", 128)
        : undefined,

      actorType: props.actorType,

      actorReference: props.actorReference
        ? requireText(props.actorReference, "actorReference", 128)
        : undefined,

      visibility: props.visibility,
      metadata: cloneMetadata(props.metadata)
    };
  }

  getId(): string {
    return this.props.id;
  }

  getResidentId(): string {
    return this.props.residentId;
  }

  getEventType(): ResidentTimelineEventType {
    return this.props.eventType;
  }

  getTitle(): string {
    return this.props.title;
  }

  getDescription(): string {
    return this.props.description;
  }

  getOccurredAt(): Date {
    return new Date(this.props.occurredAt.getTime());
  }

  getRecordedAt(): Date {
    return new Date(this.props.recordedAt!.getTime());
  }

  getVisibility(): TimelineVisibility {
    return this.props.visibility;
  }

  getActorType(): TimelineActorType {
    return this.props.actorType;
  }

  isVisibleToResident(): boolean {
    return this.props.visibility === "resident";
  }

  isVisibleToAuthorizedStaff(): boolean {
    return (
      this.props.visibility === "resident" ||
      this.props.visibility === "authorized_staff"
    );
  }

  isAssociatedWith(recordId: string): boolean {
    const normalizedId = recordId.trim();

    if (!normalizedId) {
      return false;
    }

    return [
      this.props.sourceRecordId,
      this.props.relatedCaseId,
      this.props.relatedAppealId,
      this.props.relatedComplaintId,
      this.props.relatedResolutionId,
      this.props.relatedDocumentId
    ].some((id) => id === normalizedId);
  }

  toJSON(): ResidentTimelineEventJSON {
    return {
      id: this.props.id,
      residentId: this.props.residentId,
      eventType: this.props.eventType,
      title: this.props.title,
      description: this.props.description,
      occurredAt: this.props.occurredAt.toISOString(),
      recordedAt: this.props.recordedAt!.toISOString(),
      sourceSystem: this.props.sourceSystem,
      sourceRecordId: this.props.sourceRecordId,
      relatedCaseId: this.props.relatedCaseId,
      relatedAppealId: this.props.relatedAppealId,
      relatedComplaintId: this.props.relatedComplaintId,
      relatedResolutionId: this.props.relatedResolutionId,
      relatedDocumentId: this.props.relatedDocumentId,
      actorType: this.props.actorType,
      actorReference: this.props.actorReference,
      visibility: this.props.visibility,
      metadata: { ...this.props.metadata }
    };
  }
}
