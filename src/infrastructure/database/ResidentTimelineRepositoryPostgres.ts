
import type { Pool, PoolClient, QueryResultRow } from "pg";

import {
  ResidentTimelineEvent,
} from "../../domain/entities/ResidentTimelineEvent.js";

import {
  ResidentTimelineQueryRepository,
  ResidentTimelineQueryFilters,
  ResidentTimelineQueryOptions,
  ResidentTimelineQueryResult,
  ResidentTimelineQueryValidator,
  createTimelineQueryResult,
} from "../../domain/repositories/ResidentTimelineQueryRepository.js";

import {
  ResidentTimelineDatabaseRecord,
  ResidentTimelineModel,
} from "./ResidentTimelineModel.js";

interface CountRow extends QueryResultRow {
  total: string;
}

export class ResidentTimelineRepositoryPostgres
  implements ResidentTimelineQueryRepository
{
  constructor(private readonly pool: Pool) {}

  async query(
    filters: ResidentTimelineQueryFilters,
    options: ResidentTimelineQueryOptions
  ): Promise<ResidentTimelineQueryResult> {
    ResidentTimelineQueryValidator.validateFilters(filters);
    ResidentTimelineQueryValidator.validateOptions(options);

    const values: unknown[] = [filters.residentId];

    const conditions = ["resident_id = $1"];

    if (filters.relatedRecordId) {
      values.push(filters.relatedRecordId);
      conditions.push(`related_record_id = $${values.length}`);
    }

    if (filters.eventTypes?.length) {
      values.push(filters.eventTypes);
      conditions.push(`event_type = ANY($${values.length}::text[])`);
    }

    if (filters.startDate) {
      values.push(filters.startDate);
      conditions.push(`occurred_at >= $${values.length}`);
    }

    if (filters.endDate) {
      values.push(filters.endDate);
      conditions.push(`occurred_at <= $${values.length}`);
    }

    if (filters.visibleToResidentOnly) {
      values.push("resident");
      conditions.push(`visibility = $${values.length}`);
    }

    const whereClause = conditions.join(" AND ");

    const countResult = await this.pool.query<CountRow>(
      `
        SELECT COUNT(*)::text AS total
        FROM resident_timeline_events
        WHERE ${whereClause}
      `,
      values
    );

    const total = Number(countResult.rows[0]?.total ?? 0);

    const sortColumns: Record<string, string> = {
      occurredAt: "occurred_at",
      eventType: "event_type",
    };

    const sortColumn = sortColumns[options.sortBy];
    const direction =
      options.sortDirection === "asc" ? "ASC" : "DESC";

    const offset = (options.page - 1) * options.pageSize;

    const queryValues = [...values, options.pageSize, offset];

    const result = await this.pool.query<
      ResidentTimelineDatabaseRecord & QueryResultRow
    >(
      `
        SELECT
          id,
          resident_id,
          related_record_id,
          event_type,
          actor_type,
          actor_reference,
          visibility,
          description,
          metadata,
          occurred_at,
          recorded_at
        FROM resident_timeline_events
        WHERE ${whereClause}
        ORDER BY ${sortColumn} ${direction}, id ASC
        LIMIT $${values.length + 1}
        OFFSET $${values.length + 2}
      `,
      queryValues
    );

    const events = result.rows.map((record) =>
      ResidentTimelineModel.toDomain(record)
    );

    return createTimelineQueryResult(
      events,
      total,
      options.page,
      options.pageSize
    );
  }

  async count(
    filters: ResidentTimelineQueryFilters
  ): Promise<number> {
    ResidentTimelineQueryValidator.validateFilters(filters);

    const values: unknown[] = [filters.residentId];
    const conditions = ["resident_id = $1"];

    if (filters.relatedRecordId) {
      values.push(filters.relatedRecordId);
      conditions.push(`related_record_id = $${values.length}`);
    }

    if (filters.eventTypes?.length) {
      values.push(filters.eventTypes);
      conditions.push(`event_type = ANY($${values.length}::text[])`);
    }

    if (filters.startDate) {
      values.push(filters.startDate);
      conditions.push(`occurred_at >= $${values.length}`);
    }

    if (filters.endDate) {
      values.push(filters.endDate);
      conditions.push(`occurred_at <= $${values.length}`);
    }

    if (filters.visibleToResidentOnly) {
      values.push("resident");
      conditions.push(`visibility = $${values.length}`);
    }

    const result = await this.pool.query<CountRow>(
      `
        SELECT COUNT(*)::text AS total
        FROM resident_timeline_events
        WHERE ${conditions.join(" AND ")}
      `,
      values
    );

    return Number(result.rows[0]?.total ?? 0);
  }

  async findLatest(
    residentId: string,
    limit: number
  ): Promise<ResidentTimelineEvent[]> {
    if (!residentId?.trim()) {
      throw new Error("Resident ID is required.");
    }

    this.validateLimit(limit);

    const result = await this.pool.query<
      ResidentTimelineDatabaseRecord & QueryResultRow
    >(
      `
        SELECT
          id,
          resident_id,
          related_record_id,
          event_type,
          actor_type,
          actor_reference,
          visibility,
          description,
          metadata,
          occurred_at,
          recorded_at
        FROM resident_timeline_events
        WHERE resident_id = $1
        ORDER BY occurred_at DESC, id ASC
        LIMIT $2
      `,
      [residentId, limit]
    );

    return result.rows.map((record) =>
      ResidentTimelineModel.toDomain(record)
    );
  }

  async findByEventTypes(
    residentId: string,
    eventTypes: string[],
    limit: number
  ): Promise<ResidentTimelineEvent[]> {
    if (!residentId?.trim()) {
      throw new Error("Resident ID is required.");
    }

    if (!eventTypes.length || eventTypes.some((type) => !type.trim())) {
      throw new Error("Valid event types are required.");
    }

    this.validateLimit(limit);

    const result = await this.pool.query<
      ResidentTimelineDatabaseRecord & QueryResultRow
    >(
      `
        SELECT
          id,
          resident_id,
          related_record_id,
          event_type,
          actor_type,
          actor_reference,
          visibility,
          description,
          metadata,
          occurred_at,
          recorded_at
        FROM resident_timeline_events
        WHERE resident_id = $1
          AND event_type = ANY($2::text[])
        ORDER BY occurred_at DESC, id ASC
        LIMIT $3
      `,
      [residentId, eventTypes, limit]
    );

    return result.rows.map((record) =>
      ResidentTimelineModel.toDomain(record)
    );
  }

  async existsById(eventId: string): Promise<boolean> {
    if (!eventId?.trim()) {
      throw new Error("Event ID is required.");
    }

    const result = await this.pool.query(
      `
        SELECT 1
        FROM resident_timeline_events
        WHERE id = $1
        LIMIT 1
      `,
      [eventId]
    );

    return result.rowCount !== null && result.rowCount > 0;
  }

  async insert(
    event: ResidentTimelineEvent,
    client?: PoolClient
  ): Promise<ResidentTimelineEvent> {
    const record = ResidentTimelineModel.toInsertRecord(event);
    const database = client ?? this.pool;

    const result = await database.query<
      ResidentTimelineDatabaseRecord & QueryResultRow
    >(
      `
        INSERT INTO resident_timeline_events (
          id,
          resident_id,
          related_record_id,
          event_type,
          actor_type,
          actor_reference,
          visibility,
          description,
          metadata,
          occurred_at,
          recorded_at
        )
        VALUES (
          $1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11
        )
        RETURNING
          id,
          resident_id,
          related_record_id,
          event_type,
          actor_type,
          actor_reference,
          visibility,
          description,
          metadata,
          occurred_at,
          recorded_at
      `,
      [
        record.id,
        record.resident_id,
        record.related_record_id,
        record.event_type,
        record.actor_type,
        record.actor_reference,
        record.visibility,
        record.description,
        JSON.stringify(record.metadata),
        record.occurred_at,
        record.recorded_at,
      ]
    );

    return ResidentTimelineModel.toDomain(result.rows[0]);
  }

  private validateLimit(limit: number): void {
    if (
      !Number.isInteger(limit) ||
      limit < 1 ||
      limit > 1000
    ) {
      throw new Error(
        "Limit must be an integer between 1 and 1000."
      );
    }
  }
}
