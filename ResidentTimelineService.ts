
import {
  ResidentTimelineEvent,
  ResidentTimelineEventType,
  TimelineVisibility,
  TimelineActorType,
  TimelineMetadataValue
} from "../entities/ResidentTimelineEvent.js";

import {
  ResidentTimelineRepository,
  ResidentTimelineQuery,
  ResidentTimelinePage,
  validateTimelineQuery
} from "../repositories/ResidentTimelineRepository.js";

export interface CreateTimelineEventInput {
  id: string;
  residentId: string;
  eventType: ResidentTimelineEventType;
  title: string;
  description: string;

  occurredAt?: Date;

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

export interface TimelineAccessContext {
  requesterId: string;
  residentId: string;
  role:
    | "resident"
    | "authorized_advocate"
    | "case_coordinator"
    | "appeals_specialist"
    | "complaints_officer"
    | "supervisor"
    | "compliance_auditor"
    | "system_administrator";

  isResidentOwner: boolean;
  hasAuthorizedRelationship: boolean;
  hasInternalTimelinePermission: boolean;
}

export interface ResidentTimelineServiceDependencies {
  repository: ResidentTimelineRepository;

  /**
   * Must verify that the requester may access this resident's
   * records. This must not rely solely on caller-supplied flags.
   */
  authorizeAccess: (
    context: TimelineAccessContext
  ) => Promise<boolean>;

  /**
   * Must verify that the requester may create a timeline event
   * for the specified resident.
   */
  authorizeEventCreation: (
    context: TimelineAccessContext
  ) => Promise<boolean>;
}

export class ResidentTimelineService {
  private readonly repository: ResidentTimelineRepository;
  private readonly authorizeAccess: ResidentTimelineServiceDependencies["authorizeAccess"];
  private readonly authorizeEventCreation: ResidentTimelineServiceDependencies["authorizeEventCreation"];

  constructor(dependencies: ResidentTimelineServiceDependencies) {
    if (!dependencies.repository) {
      throw new Error("Timeline repository is required.");
    }

    this.repository = dependencies.repository;
    this.authorizeAccess = dependencies.authorizeAccess;
    this.authorizeEventCreation = dependencies.authorizeEventCreation;
  }

  async recordEvent(
    input: CreateTimelineEventInput,
    context: TimelineAccessContext
  ): Promise<ResidentTimelineEvent> {
    this.validateContext(input.residentId, context);

    const authorized = await this.authorizeEventCreation(context);

    if (!authorized) {
      throw new Error("You are not authorized to record this event.");
    }

    const existing = await this.repository.exists(input.id);

    if (existing) {
      throw new Error("Timeline event already exists.");
    }

    const event = new ResidentTimelineEvent({
      ...input,
      occurredAt: input.occurredAt ?? new Date(),
      recordedAt: new Date()
    });

    return this.repository.create(event);
  }

  async getResidentTimeline(
    query: ResidentTimelineQuery,
    context: TimelineAccessContext
  ): Promise<ResidentTimelinePage> {
    this.validateContext(query.residentId, context);
    validateTimelineQuery(query);

    const authorized = await this.authorizeAccess(context);

    if (!authorized) {
      throw new Error("You are not authorized to view this timeline.");
    }

    const includeStaffEvents =
      context.role !== "resident" &&
      context.hasInternalTimelinePermission;

    const page = await this.repository.findByResident({
      ...query,
      includeAuthorizedStaffEvents: includeStaffEvents
    });

    const visibleEvents = page.events.filter((event) => {
      if (event.getVisibility() === "internal_only") {
        return includeStaffEvents;
      }

      if (event.getVisibility() === "authorized_staff") {
        return context.role !== "resident";
      }

      return true;
    });

    return {
      ...page,
      events: visibleEvents,
      total: visibleEvents.length,
      hasMore: visibleEvents.length === page.limit
        ? page.hasMore
        : false
    };
  }

  async getEventsForRelatedRecord(
    residentId: string,
    recordId: string,
    context: TimelineAccessContext
  ): Promise<ResidentTimelineEvent[]> {
    this.validateContext(residentId, context);

    if (!recordId.trim()) {
      throw new Error("A related record ID is required.");
    }

    const authorized = await this.authorizeAccess(context);

    if (!authorized) {
      throw new Error("You are not authorized to view these events.");
    }

    const events = await this.repository.findByRelatedRecord(
      residentId,
      recordId
    );

    const includeStaffEvents =
      context.role !== "resident" &&
      context.hasInternalTimelinePermission;

    return events.filter((event) => {
      if (event.getResidentId() !== residentId) {
        return false;
      }

      if (event.getVisibility() === "internal_only") {
        return includeStaffEvents;
      }

      if (event.getVisibility() === "authorized_staff") {
        return context.role !== "resident";
      }

      return true;
    });
  }

  private validateContext(
    residentId: string,
    context: TimelineAccessContext
  ): void {
    if (!context.requesterId?.trim()) {
      throw new Error("Requester identity is required.");
    }

    if (!residentId?.trim()) {
      throw new Error("Resident identity is required.");
    }

    if (context.residentId !== residentId) {
      throw new Error("Timeline resident does not match access context.");
    }

    if (
      context.role === "resident" &&
      !context.isResidentOwner
    ) {
      throw new Error("Resident ownership could not be verified.");
    }

    if (
      context.role === "authorized_advocate" &&
      !context.hasAuthorizedRelationship
    ) {
      throw new Error("An authorized resident relationship is required.");
    }
  }
}
