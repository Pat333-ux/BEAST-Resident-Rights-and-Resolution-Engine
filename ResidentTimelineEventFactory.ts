
import {
  ResidentTimelineEvent,
  ResidentTimelineEventType,
  TimelineActorType,
  TimelineVisibility,
  TimelineMetadataValue
} from "../entities/ResidentTimelineEvent.js";

export interface TimelineEventFactoryInput {
  id: string;
  residentId: string;

  eventType: ResidentTimelineEventType;
  title: string;
  description: string;

  sourceSystem: string;
  sourceRecordId?: string;

  relatedCaseId?: string;
  relatedAppealId?: string;
  relatedComplaintId?: string;
  relatedResolutionId?: string;
  relatedDocumentId?: string;

  actorType: TimelineActorType;
  actorReference?: string;

  visibility?: TimelineVisibility;

  occurredAt?: Date;

  metadata?: Record<string, TimelineMetadataValue>;
}

export class ResidentTimelineEventFactory {
  /**
   * Creates a validated timeline event.
   *
   * Visibility defaults to resident-visible only for events
   * that are explicitly intended for resident communication.
   * Callers must select visibility for all other event types.
   */
  static create(
    input: TimelineEventFactoryInput
  ): ResidentTimelineEvent {
    const visibility = input.visibility ??
      ResidentTimelineEventFactory.getDefaultVisibility(
        input.eventType
      );

    return new ResidentTimelineEvent({
      ...input,
      visibility,
      occurredAt: input.occurredAt ?? new Date(),
      recordedAt: new Date()
    });
  }

  /**
   * Creates a resident-visible service milestone.
   */
  static createResidentMilestone(
    input: Omit<TimelineEventFactoryInput, "visibility">
  ): ResidentTimelineEvent {
    return this.create({
      ...input,
      visibility: "resident"
    });
  }

  /**
   * Creates an authorized-staff event.
   */
  static createStaffEvent(
    input: Omit<TimelineEventFactoryInput, "visibility">
  ): ResidentTimelineEvent {
    return this.create({
      ...input,
      visibility: "authorized_staff"
    });
  }

  /**
   * Creates an internal event.
   *
   * Internal events must never be exposed through resident
   * timeline endpoints.
   */
  static createInternalEvent(
    input: Omit<TimelineEventFactoryInput, "visibility">
  ): ResidentTimelineEvent {
    return this.create({
      ...input,
      visibility: "internal_only"
    });
  }

  /**
   * Provides visibility defaults for common event types.
   *
   * Events not listed here default to staff-only visibility
   * so that sensitive information is not accidentally exposed.
   */
  private static getDefaultVisibility(
    eventType: ResidentTimelineEventType
  ): TimelineVisibility {
    const residentVisibleEvents: ResidentTimelineEventType[] = [
      "case_created",
      "appeal_submitted",
      "appeal_acknowledged",
      "hearing_scheduled",
      "complaint_submitted",
      "complaint_acknowledged",
      "resolution_proposed",
      "resolution_completed",
      "notification_sent",
      "service_referral",
      "consent_granted",
      "consent_withdrawn"
    ];

    if (residentVisibleEvents.includes(eventType)) {
      return "resident";
    }

    return "authorized_staff";
  }
}
