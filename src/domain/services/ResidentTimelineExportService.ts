
import {
  ResidentTimelineEntry,
} from "../dto/ResidentTimelineEntry.js";

export type TimelineExportFormat = "json" | "csv";

export interface TimelineExportContext {
  requesterId: string;
  residentId: string;
  isResident: boolean;
  isAuthorizedAdvocate: boolean;
}

export interface TimelineExportPolicy {
  canExportTimeline(
    context: TimelineExportContext
  ): Promise<boolean>;
}

export interface TimelineExportRequest {
  residentId: string;
  format: TimelineExportFormat;
  entries: ResidentTimelineEntry[];
  includeMetadata?: boolean;
}

export interface TimelineExportResult {
  fileName: string;
  contentType: string;
  format: TimelineExportFormat;
  generatedAt: string;
  recordCount: number;
  content: string;
}

export class ResidentTimelineExportService {
  constructor(
    private readonly policy: TimelineExportPolicy
  ) {}

  async export(
    request: TimelineExportRequest,
    context: TimelineExportContext
  ): Promise<TimelineExportResult> {
    this.validateRequest(request, context);

    const authorized =
      await this.policy.canExportTimeline(context);

    if (!authorized) {
      throw new Error(
        "You are not authorized to export this timeline."
      );
    }

    const entries = request.entries.filter(
      (entry) =>
        entry.residentId === request.residentId &&
        entry.visibility === "resident"
    );

    const generatedAt = new Date().toISOString();

    if (request.format === "json") {
      return this.exportJson(
        request,
        entries,
        generatedAt
      );
    }

    return this.exportCsv(
      request,
      entries,
      generatedAt
    );
  }

  private validateRequest(
    request: TimelineExportRequest,
    context: TimelineExportContext
  ): void {
    if (!request.residentId || !context.requesterId) {
      throw new Error(
        "Resident and requester identifiers are required."
      );
    }

    if (request.residentId !== context.residentId) {
      throw new Error(
        "The requested resident does not match the authorized context."
      );
    }

    if (
      request.format !== "json" &&
      request.format !== "csv"
    ) {
      throw new Error("Unsupported export format.");
    }

    if (!Array.isArray(request.entries)) {
      throw new Error("Timeline entries must be an array.");
    }

    if (request.entries.length > 10000) {
      throw new Error(
        "Export exceeds the maximum of 10,000 entries."
      );
    }
  }

  private exportJson(
    request: TimelineExportRequest,
    entries: ResidentTimelineEntry[],
    generatedAt: string
  ): TimelineExportResult {
    const content = JSON.stringify(
      {
        reportType: "BEAST Resident Timeline Export",
        residentId: request.residentId,
        generatedAt,
        recordCount: entries.length,
        entries: entries.map((entry) =>
          this.sanitizeEntry(
            entry,
            request.includeMetadata ?? true
          )
        ),
      },
      null,
      2
    );

    return {
      fileName: this.createFileName(
        request.residentId,
        "json"
      ),
      contentType: "application/json",
      format: "json",
      generatedAt,
      recordCount: entries.length,
      content,
    };
  }

  private exportCsv(
    request: TimelineExportRequest,
    entries: ResidentTimelineEntry[],
    generatedAt: string
  ): TimelineExportResult {
    const headers = [
      "Event ID",
      "Category",
      "Event Type",
      "Title",
      "Description",
      "Occurred At",
      "Actor",
      "Status",
      "Priority",
      "Requires Attention",
      "Related Record ID",
    ];

    if (request.includeMetadata ?? true) {
      headers.push("Metadata");
    }

    const rows = entries.map((entry) => {
      const row = [
        entry.id,
        entry.category,
        entry.eventType,
        entry.title,
        entry.description,
        entry.occurredAt,
        entry.actorLabel,
        entry.status,
        entry.priority,
        String(entry.requiresAttention),
        entry.relatedRecordId ?? "",
      ];

      if (request.includeMetadata ?? true) {
        row.push(
          JSON.stringify(
            this.sanitizeMetadata(entry.metadata)
          )
        );
      }

      return row.map((value) => this.escapeCsv(value));
    });

    const content = [
      headers.map((header) => this.escapeCsv(header)).join(","),
      ...rows.map((row) => row.join(",")),
    ].join("\r\n");

    return {
      fileName: this.createFileName(
        request.residentId,
        "csv"
      ),
      contentType: "text/csv; charset=utf-8",
      format: "csv",
      generatedAt,
      recordCount: entries.length,
      content,
    };
  }

  private sanitizeEntry(
    entry: ResidentTimelineEntry,
    includeMetadata: boolean
  ): ResidentTimelineEntry {
    return {
      ...entry,
      metadata: includeMetadata
        ? this.sanitizeMetadata(entry.metadata)
        : {},
    };
  }

  private sanitizeMetadata(
    metadata: ResidentTimelineEntry["metadata"]
  ): ResidentTimelineEntry["metadata"] {
    const allowedKeys = new Set([
      "status",
      "referenceNumber",
      "category",
      "documentType",
      "serviceCategory",
      "actionRequired",
      "deadlineDate",
    ]);

    const safeMetadata: ResidentTimelineEntry["metadata"] = {};

    for (const [key, value] of Object.entries(metadata ?? {})) {
      if (allowedKeys.has(key)) {
        safeMetadata[
          key as keyof ResidentTimelineEntry["metadata"]
        ] = value as never;
      }
    }

    return safeMetadata;
  }

  private escapeCsv(value: string): string {
    const safeValue = /^[=+\-@\t\r]/.test(value)
      ? `'${value}`
      : value;

    return `"${safeValue.replace(/"/g, '""')}"`;
  }

  private createFileName(
    residentId: string,
    extension: TimelineExportFormat
  ): string {
    const safeId = residentId.replace(
      /[^a-zA-Z0-9_-]/g,
      ""
    );

    return `beast-timeline-${safeId}-${Date.now()}.${extension}`;
  }
}
