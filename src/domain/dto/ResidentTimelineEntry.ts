
export type TimelineEntryCategory =
  | "case"
  | "appeal"
  | "complaint"
  | "document"
  | "resolution"
  | "notification"
  | "service"
  | "consent"
  | "general";

export type TimelineEntryPriority =
  | "low"
  | "normal"
  | "high"
  | "urgent";

export type TimelineEntryStatus =
  | "completed"
  | "pending"
  | "in_progress"
  | "requires_action"
  | "information";

export interface TimelineEntryMetadata {
  status?: string;
  referenceNumber?: string;
  category?: string;
  documentType?: string;
  serviceCategory?: string;
  actionRequired?: boolean;
  deadlineDate?: string;
}

export interface ResidentTimelineEntry {
  id: string;
  residentId: string;

  relatedRecordId?: string;
  relatedRecordType?: string;

  category: TimelineEntryCategory;
  eventType: string;

  title: string;
  description: string;

  occurredAt: string;
  displayDate: string;

  actorLabel: string;

  status: TimelineEntryStatus;
  priority: TimelineEntryPriority;

  requiresAttention: boolean;

  metadata: TimelineEntryMetadata;

  visibility: "resident";

  createdAt: string;
}

export interface ResidentTimelineResponse {
  residentId: string;

  entries: ResidentTimelineEntry[];

  pagination: {
    page: number;
    pageSize: number;
    totalEntries: number;
    totalPages: number;
    hasNextPage: boolean;
    hasPreviousPage: boolean;
  };

  generatedAt: string;
}

export interface TimelineEntryFilter {
  category?: TimelineEntryCategory;
  status?: TimelineEntryStatus;
  priority?: TimelineEntryPriority;
  requiresAttention?: boolean;
  startDate?: string;
  endDate?: string;
}

export interface TimelineEntrySort {
  field: "occurredAt" | "priority" | "category";
  direction: "asc" | "desc";
}

export class ResidentTimelineEntryFactory {
  static create(
    input: Omit<
      ResidentTimelineEntry,
      "createdAt" | "visibility"
    >
  ): ResidentTimelineEntry {
    this.validate(input);

    return {
      ...input,
      visibility: "resident",
      createdAt: new Date().toISOString(),
    };
  }

  static validate(
    input: Omit<
      ResidentTimelineEntry,
      "createdAt" | "visibility"
    >
  ): void {
    if (!input.id || !input.residentId) {
      throw new Error(
        "Timeline entry ID and resident ID are required."
      );
    }

    if (!input.title || !input.description) {
      throw new Error(
        "Timeline entry title and description are required."
      );
    }

    if (
      Number.isNaN(Date.parse(input.occurredAt)) ||
      Number.isNaN(Date.parse(input.displayDate))
    ) {
      throw new Error(
        "Timeline entry dates must be valid date strings."
      );
    }

    if (
      !Number.isFinite(input.priority === "low" ? 1 : 1)
    ) {
      throw new Error("Invalid timeline entry priority.");
    }

    if (
      input.metadata.deadlineDate &&
      Number.isNaN(Date.parse(input.metadata.deadlineDate))
    ) {
      throw new Error(
        "Timeline deadline date must be valid."
      );
    }
  }
}
