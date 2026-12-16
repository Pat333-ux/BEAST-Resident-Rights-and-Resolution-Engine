
import {
  ResidentTimelineEvent,
} from "../entities/ResidentTimelineEvent.js";

export interface TimelineProjectionContext {
  residentId: string;
  requesterId: string;
  isResident: boolean;
  isAuthorizedAdvocate: boolean;
  hasStaffAccess: boolean;
}

export interface ResidentTimelineProjection {
  eventId: string;
  residentId: string;
  relatedRecordId?: string;
  eventType: string;
  title: string;
  description: string;
  occurredAt: string;
  displayDate: string;
  actorLabel: string;
  requiresAttention: boolean;
  visibility: "resident";
  metadata: Record<string, string | number | boolean | null>;
}

export interface TimelineProjectionPolicy {
  canViewResidentTimeline(
    context: TimelineProjectionContext
  ): Promise<boolean>;

  canViewRelatedRecord(
    context: TimelineProjectionContext,
    relatedRecordId: string
  ): Promise<boolean>;
}

export class ResidentTimelineProjectionService {
  constructor(
    private readonly policy: TimelineProjectionPolicy
  ) {}

  async project(
    events: ResidentTimelineEvent[],
    context: TimelineProjectionContext
  ): Promise<ResidentTimelineProjection[]> {
    if (!context.residentId || !context.requesterId) {
      throw new Error(
        "A valid resident and requester are required."
      );
    }

    const authorized =
      await this.policy.canViewResidentTimeline(context);

    if (!authorized) {
      throw new Error(
        "Access to this timeline is not authorized."
      );
    }

    const residentEvents = events.filter(
      (event) =>
        event.residentId === context.residentId &&
        event.isVisibleToResident()
    );

    const projections: ResidentTimelineProjection[] = [];

    for (const event of residentEvents) {
      if (
        event.relatedRecordId &&
        !(await this.policy.canViewRelatedRecord(
          context,
          event.relatedRecordId
        ))
      ) {
        continue;
      }

      projections.push(this.toResidentProjection(event));
    }

    return projections.sort(
      (a, b) =>
        new Date(b.occurredAt).getTime() -
        new Date(a.occurredAt).getTime()
    );
  }

  private toResidentProjection(
    event: ResidentTimelineEvent
  ): ResidentTimelineProjection {
    const presentation = this.getPresentation(
      event.eventType
    );

    return {
      eventId: event.id,
      residentId: event.residentId,
      relatedRecordId: event.relatedRecordId,
      eventType: event.eventType,
      title: presentation.title,
      description: presentation.description,
      occurredAt: event.occurredAt.toISOString(),
      displayDate: event.occurredAt.toLocaleDateString(
        "en-US",
        {
          year: "numeric",
          month: "long",
          day: "numeric",
        }
      ),
      actorLabel: this.getActorLabel(event.actorType),
      requiresAttention: presentation.requiresAttention,
      visibility: "resident",
      metadata: this.filterSafeMetadata(event.metadata),
    };
  }

  private getPresentation(
    eventType: string
  ): {
    title: string;
    description: string;
    requiresAttention: boolean;
  } {
    const presentations: Record<
      string,
      {
        title: string;
        description: string;
        requiresAttention: boolean;
      }
    > = {
      case_created: {
        title: "Case opened",
        description:
          "A new administrative case has been recorded.",
        requiresAttention: false,
      },
      case_updated: {
        title: "Case updated",
        description:
          "Information associated with this case has changed.",
        requiresAttention: false,
      },
      status_changed: {
        title: "Status changed",
        description:
          "The status of a related record has been updated.",
        requiresAttention: false,
      },
      document_uploaded: {
        title: "Document received",
        description:
          "A document has been added to the record.",
        requiresAttention: false,
      },
      document_reviewed: {
        title: "Document reviewed",
        description:
          "A document review has been recorded.",
        requiresAttention: false,
      },
      appeal_submitted: {
        title: "Appeal submitted",
        description:
          "An appeal submission has been recorded. Confirm receipt with the responsible agency.",
        requiresAttention: true,
      },
      appeal_acknowledged: {
        title: "Appeal acknowledged",
        description:
          "An acknowledgment of the appeal has been recorded.",
        requiresAttention: false,
      },
      hearing_scheduled: {
        title: "Hearing scheduled",
        description:
          "A hearing date has been recorded. Review the official notice for details.",
        requiresAttention: true,
      },
      complaint_submitted: {
        title: "Complaint submitted",
        description:
          "A complaint submission has been recorded.",
        requiresAttention: false,
      },
      complaint_acknowledged: {
        title: "Complaint acknowledged",
        description:
          "An acknowledgment of the complaint has been recorded.",
        requiresAttention: false,
      },
      resolution_proposed: {
        title: "Resolution proposed",
        description:
          "A proposed resolution is available for review.",
        requiresAttention: true,
      },
      resolution_updated: {
        title: "Resolution updated",
        description:
          "The status of a proposed resolution has changed.",
        requiresAttention: false,
      },
      resolution_completed: {
        title: "Resolution completed",
        description:
          "A resolution completion event has been recorded.",
        requiresAttention: false,
      },
      notification_sent: {
        title: "Notification sent",
        description:
          "A notification delivery attempt has been recorded.",
        requiresAttention: false,
      },
      service_referral: {
        title: "Service referral",
        description:
          "A referral to an additional service has been recorded.",
        requiresAttention: false,
      },
      consent_granted: {
        title: "Consent recorded",
        description:
          "A consent authorization has been recorded.",
        requiresAttention: false,
      },
      consent_withdrawn: {
        title: "Consent withdrawn",
        description:
          "A consent withdrawal has been recorded.",
        requiresAttention: false,
      },
      other: {
        title: "Record activity",
        description:
          "An activity associated with this record has been recorded.",
        requiresAttention: false,
      },
    };

    return (
      presentations[eventType] ?? {
        title: "Record activity",
        description:
          "An update has been recorded in your timeline.",
        requiresAttention: false,
      }
    );
  }

  private getActorLabel(actorType: string): string {
    const labels: Record<string, string> = {
      resident: "You",
      staff: "Authorized staff",
      agency: "Agency",
      system: "BEAST system",
      provider: "Service provider",
    };

    return labels[actorType] ?? "Authorized participant";
  }

  private filterSafeMetadata(
    metadata: Record<string, unknown>
  ): Record<string, string | number | boolean | null> {
    const allowedKeys = new Set([
      "status",
      "category",
      "referenceNumber",
      "documentType",
      "serviceCategory",
      "actionRequired",
      "deadlineDate",
    ]);

    const result: Record<
      string,
      string | number | boolean | null
    > = {};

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
        result[key] = value;
      }
    }

    return result;
  }
}
