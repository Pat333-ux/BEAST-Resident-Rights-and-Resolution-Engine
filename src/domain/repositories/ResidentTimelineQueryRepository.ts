
import {
  ResidentTimelineEvent,
} from "../entities/ResidentTimelineEvent.js";

export type TimelineQuerySortField =
  | "occurredAt"
  | "eventType";

export type TimelineQuerySortDirection =
  | "asc"
  | "desc";

export interface ResidentTimelineQueryFilters {
  residentId: string;
  relatedRecordId?: string;
  eventTypes?: string[];
  startDate?: Date;
  endDate?: Date;
  visibleToResidentOnly?: boolean;
}

export interface ResidentTimelineQueryOptions {
  page: number;
  pageSize: number;
  sortBy: TimelineQuerySortField;
  sortDirection: TimelineQuerySortDirection;
}

export interface ResidentTimelineQueryResult {
  events: ResidentTimelineEvent[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
  hasNextPage: boolean;
  hasPreviousPage: boolean;
}

export interface ResidentTimelineQueryRepository {
  query(
    filters: ResidentTimelineQueryFilters,
    options: ResidentTimelineQueryOptions
  ): Promise<ResidentTimelineQueryResult>;

  count(
    filters: ResidentTimelineQueryFilters
  ): Promise<number>;

  findLatest(
    residentId: string,
    limit: number
  ): Promise<ResidentTimelineEvent[]>;

  findByEventTypes(
    residentId: string,
    eventTypes: string[],
    limit: number
  ): Promise<ResidentTimelineEvent[]>;

  existsById(
    eventId: string
  ): Promise<boolean>;
}

export class ResidentTimelineQueryValidator {
  static validateFilters(
    filters: ResidentTimelineQueryFilters
  ): void {
    if (!filters.residentId?.trim()) {
      throw new Error("Resident ID is required.");
    }

    if (
      filters.relatedRecordId !== undefined &&
      !filters.relatedRecordId.trim()
    ) {
      throw new Error(
        "Related record ID cannot be empty."
      );
    }

    if (
      filters.startDate &&
      Number.isNaN(filters.startDate.getTime())
    ) {
      throw new Error("Invalid start date.");
    }

    if (
      filters.endDate &&
      Number.isNaN(filters.endDate.getTime())
    ) {
      throw new Error("Invalid end date.");
    }

    if (
      filters.startDate &&
      filters.endDate &&
      filters.startDate > filters.endDate
    ) {
      throw new Error(
        "Start date cannot be after end date."
      );
    }

    if (
      filters.eventTypes &&
      (
        filters.eventTypes.length === 0 ||
        filters.eventTypes.some(
          (eventType) => !eventType.trim()
        )
      )
    ) {
      throw new Error(
        "Event types must contain valid values."
      );
    }
  }

  static validateOptions(
    options: ResidentTimelineQueryOptions
  ): void {
    if (
      !Number.isInteger(options.page) ||
      options.page < 1
    ) {
      throw new Error(
        "Page must be a positive integer."
      );
    }

    if (
      !Number.isInteger(options.pageSize) ||
      options.pageSize < 1 ||
      options.pageSize > 100
    ) {
      throw new Error(
        "Page size must be between 1 and 100."
      );
    }

    if (
      !["occurredAt", "eventType"].includes(
        options.sortBy
      )
    ) {
      throw new Error("Unsupported sort field.");
    }

    if (
      !["asc", "desc"].includes(
        options.sortDirection
      )
    ) {
      throw new Error("Unsupported sort direction.");
    }
  }
}

export function createTimelineQueryResult(
  events: ResidentTimelineEvent[],
  total: number,
  page: number,
  pageSize: number
): ResidentTimelineQueryResult {
  const totalPages = Math.ceil(total / pageSize);

  return {
    events,
    total,
    page,
    pageSize,
    totalPages,
    hasNextPage: page < totalPages,
    hasPreviousPage: page > 1,
  };
}
