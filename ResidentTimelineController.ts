
import type {
  Request,
  Response,
  NextFunction
} from "express";

import {
  ResidentTimelineService,
  CreateTimelineEventInput,
  TimelineAccessContext
} from "../../domain/services/ResidentTimelineService.js";

import {
  ResidentTimelineQuery
} from "../../domain/repositories/ResidentTimelineRepository.js";

export interface AuthenticatedTimelineRequest extends Request {
  user?: {
    id: string;
    residentId?: string;
    role: TimelineAccessContext["role"];
  };

  timelineAccess?: {
    isResidentOwner: boolean;
    hasAuthorizedRelationship: boolean;
    hasInternalTimelinePermission: boolean;
  };
}

export class ResidentTimelineController {
  constructor(
    private readonly service: ResidentTimelineService
  ) {}

  getResidentTimeline = async (
    req: AuthenticatedTimelineRequest,
    res: Response,
    next: NextFunction
  ): Promise<void> => {
    try {
      const context = this.getAccessContext(req);

      const query: ResidentTimelineQuery = {
        residentId: this.getResidentId(req),
        fromDate: this.parseOptionalDate(req.query.fromDate),
        toDate: this.parseOptionalDate(req.query.toDate),
        limit: this.parseOptionalInteger(req.query.limit),
        offset: this.parseOptionalInteger(req.query.offset),
        eventTypes: this.parseEventTypes(req.query.eventTypes)
      };

      const result = await this.service.getResidentTimeline(
        query,
        context
      );

      res.status(200).json({
        success: true,
        data: result,
        meta: {
          residentId: query.residentId,
          total: result.total,
          limit: result.limit,
          offset: result.offset,
          hasMore: result.hasMore
        }
      });
    } catch (error) {
      next(error);
    }
  };

  getRelatedRecordEvents = async (
    req: AuthenticatedTimelineRequest,
    res: Response,
    next: NextFunction
  ): Promise<void> => {
    try {
      const context = this.getAccessContext(req);
      const residentId = this.getResidentId(req);
      const recordId = this.requireParameter(
        req.params.recordId,
        "recordId"
      );

      const events = await this.service.getEventsForRelatedRecord(
        residentId,
        recordId,
        context
      );

      res.status(200).json({
        success: true,
        data: events.map((event) => event.toJSON()),
        meta: {
          residentId,
          recordId,
          total: events.length
        }
      });
    } catch (error) {
      next(error);
    }
  };

  createTimelineEvent = async (
    req: AuthenticatedTimelineRequest,
    res: Response,
    next: NextFunction
  ): Promise<void> => {
    try {
      const context = this.getAccessContext(req);
      const input = this.parseCreateEventBody(req.body);

      const event = await this.service.recordEvent(
        input,
        context
      );

      res.status(201).json({
        success: true,
        data: event.toJSON()
      });
    } catch (error) {
      next(error);
    }
  };

  private getAccessContext(
    req: AuthenticatedTimelineRequest
  ): TimelineAccessContext {
    if (!req.user?.id || !req.user.role) {
      throw new Error("Authenticated user context is required.");
    }

    if (!req.timelineAccess) {
      throw new Error("Verified timeline authorization context is required.");
    }

    return {
      requesterId: req.user.id,
      residentId: this.getResidentId(req),
      role: req.user.role,
      isResidentOwner: req.timelineAccess.isResidentOwner,
      hasAuthorizedRelationship:
        req.timelineAccess.hasAuthorizedRelationship,
      hasInternalTimelinePermission:
        req.timelineAccess.hasInternalTimelinePermission
    };
  }

  private getResidentId(
    req: AuthenticatedTimelineRequest
  ): string {
    const residentId =
      req.params.residentId ??
      req.user?.residentId;

    if (!residentId?.trim()) {
      throw new Error("Resident ID is required.");
    }

    return residentId.trim();
  }

  private requireParameter(
    value: string | undefined,
    field: string
  ): string {
    if (!value?.trim()) {
      throw new Error(`${field} is required.`);
    }

    return value.trim();
  }

  private parseOptionalDate(
    value: unknown
  ): Date | undefined {
    if (value === undefined) {
      return undefined;
    }

    if (typeof value !== "string") {
      throw new Error("Date query parameters must be strings.");
    }

    const date = new Date(value);

    if (Number.isNaN(date.getTime())) {
      throw new Error("Invalid date query parameter.");
    }

    return date;
  }

  private parseOptionalInteger(
    value: unknown
  ): number | undefined {
    if (value === undefined) {
      return undefined;
    }

    const parsed = Number(value);

    if (!Number.isInteger(parsed)) {
      throw new Error("Pagination values must be integers.");
    }

    return parsed;
  }

  private parseEventTypes(
    value: unknown
  ): string[] | undefined {
    if (value === undefined) {
      return undefined;
    }

    const values = Array.isArray(value)
      ? value
      : typeof value === "string"
        ? value.split(",")
        : null;

    if (!values || values.some(
      (item) => typeof item !== "string" || !item.trim()
    )) {
      throw new Error("Invalid event type filter.");
    }

    return values.map((item: string) => item.trim());
  }

  private parseCreateEventBody(
    body: unknown
  ): CreateTimelineEventInput {
    if (!body || typeof body !== "object" || Array.isArray(body)) {
      throw new Error("A valid timeline event body is required.");
    }

    const input = body as Record<string, unknown>;

    const requiredFields = [
      "id",
      "residentId",
      "eventType",
      "title",
      "description",
      "sourceSystem",
      "actorType",
      "visibility"
    ];

    for (const field of requiredFields) {
      if (
        typeof input[field] !== "string" ||
        !(input[field] as string).trim()
      ) {
        throw new Error(`${field} is required.`);
      }
    }

    const allowedFields = new Set([
      ...requiredFields,
      "occurredAt",
      "sourceRecordId",
      "relatedCaseId",
      "relatedAppealId",
      "relatedComplaintId",
      "relatedResolutionId",
      "relatedDocumentId",
      "actorReference",
      "metadata"
    ]);

    for (const field of Object.keys(input)) {
      if (!allowedFields.has(field)) {
        throw new Error(`Unsupported event field: ${field}`);
      }
    }

    return {
      id: input.id as string,
      residentId: input.residentId as string,
      eventType: input.eventType as CreateTimelineEventInput["eventType"],
      title: input.title as string,
      description: input.description as string,
      occurredAt: input.occurredAt
        ? new Date(input.occurredAt as string)
        : undefined,
      sourceSystem: input.sourceSystem as string,
      sourceRecordId: input.sourceRecordId as string | undefined,
      relatedCaseId: input.relatedCaseId as string | undefined,
      relatedAppealId: input.relatedAppealId as string | undefined,
      relatedComplaintId: input.relatedComplaintId as string | undefined,
      relatedResolutionId: input.relatedResolutionId as string | undefined,
      relatedDocumentId: input.relatedDocumentId as string | undefined,
      actorType: input.actorType as CreateTimelineEventInput["actorType"],
      actorReference: input.actorReference as string | undefined,
      visibility: input.visibility as CreateTimelineEventInput["visibility"],
      metadata: input.metadata as CreateTimelineEventInput["metadata"]
    };
  }
}
