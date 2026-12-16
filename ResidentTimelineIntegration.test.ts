
import {
  describe,
  it,
  expect,
  beforeEach,
  vi
} from "vitest";

import {
  ResidentTimelineEvent
} from "../../src/domain/entities/ResidentTimelineEvent.js";

import {
  ResidentTimelineService,
  TimelineAccessContext
} from "../../src/domain/services/ResidentTimelineService.js";

import {
  ResidentTimelineRepository,
  ResidentTimelineQuery,
  ResidentTimelinePage
} from "../../src/domain/repositories/ResidentTimelineRepository.js";

function buildEvent(
  overrides: Partial<ConstructorParameters<
    typeof ResidentTimelineEvent
  >[0]> = {}
): ResidentTimelineEvent {
  return new ResidentTimelineEvent({
    id: "timeline-001",
    residentId: "resident-001",
    eventType: "case_created",
    title: "Case opened",
    description: "A resident administrative case was opened.",
    occurredAt: new Date("2026-12-01T09:00:00Z"),
    recordedAt: new Date("2026-12-01T09:01:00Z"),
    sourceSystem: "BEAST-Case-Management",
    sourceRecordId: "case-001",
    relatedCaseId: "case-001",
    actorType: "system",
    visibility: "resident",
    ...overrides
  });
}

function buildContext(
  overrides: Partial<TimelineAccessContext> = {}
): TimelineAccessContext {
  return {
    requesterId: "resident-001",
    residentId: "resident-001",
    role: "resident",
    isResidentOwner: true,
    hasAuthorizedRelationship: false,
    hasInternalTimelinePermission: false,
    ...overrides
  };
}

describe("Resident Timeline Integration", () => {
  let records: ResidentTimelineEvent[];
  let repository: ResidentTimelineRepository;
  let service: ResidentTimelineService;

  let authorizeAccess: ReturnType<typeof vi.fn>;
  let authorizeEventCreation: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    records = [];

    repository = {
      create: vi.fn(async (event) => {
        if (records.some((item) => item.getId() === event.getId())) {
          throw new Error("Duplicate timeline event.");
        }

        records.push(event);
        return event;
      }),

      findById: vi.fn(async (id) =>
        records.find((event) => event.getId() === id) ?? null
      ),

      findByResident: vi.fn(async (
        query: ResidentTimelineQuery
      ): Promise<ResidentTimelinePage> => {
        const filtered = records
          .filter((event) => event.getResidentId() === query.residentId)
          .filter((event) =>
            !query.fromDate ||
            event.getOccurredAt() >= query.fromDate
          )
          .filter((event) =>
            !query.toDate ||
            event.getOccurredAt() <= query.toDate
          )
          .filter((event) =>
            !query.eventTypes ||
            query.eventTypes.includes(event.getEventType())
          )
          .filter((event) =>
            query.includeAuthorizedStaffEvents ||
            event.getVisibility() === "resident"
          )
          .sort((a, b) =>
            a.getOccurredAt().getTime() -
            b.getOccurredAt().getTime()
          );

        const offset = query.offset ?? 0;
        const limit = query.limit ?? 25;

        const page = filtered.slice(offset, offset + limit);

        return {
          events: page,
          total: filtered.length,
          limit,
          offset,
          hasMore: offset + limit < filtered.length
        };
      }),

      findByRelatedRecord: vi.fn(async (
        residentId: string,
        recordId: string
      ) =>
        records.filter((event) =>
          event.getResidentId() === residentId &&
          event.isAssociatedWith(recordId)
        )
      ),

      exists: vi.fn(async (id) =>
        records.some((event) => event.getId() === id)
      ),

      countByResident: vi.fn(async (residentId) =>
        records.filter((event) =>
          event.getResidentId() === residentId
        ).length
      )
    };

    authorizeAccess = vi.fn(async () => true);
    authorizeEventCreation = vi.fn(async () => true);

    service = new ResidentTimelineService({
      repository,
      authorizeAccess,
      authorizeEventCreation
    });
  });

  it("records and retrieves a complete resident history", async () => {
    await service.recordEvent(
      {
        id: "event-001",
        residentId: "resident-001",
        eventType: "case_created",
        title: "Case opened",
        description: "The resident's case was opened.",
        sourceSystem: "BEAST-Case-Management",
        relatedCaseId: "case-001",
        actorType: "system",
        visibility: "resident"
      },
      buildContext()
    );

    await service.recordEvent(
      {
        id: "event-002",
        residentId: "resident-001",
        eventType: "appeal_submitted",
        title: "Appeal submitted",
        description: "The resident submitted an appeal.",
        sourceSystem: "BEAST-Appeals",
        relatedCaseId: "case-001",
        relatedAppealId: "appeal-001",
        actorType: "system",
        visibility: "resident"
      },
      buildContext()
    );

    const result = await service.getResidentTimeline(
      {
        residentId: "resident-001",
        limit: 25,
        offset: 0
      },
      buildContext()
    );

    expect(result.events).toHaveLength(2);
    expect(result.events[0].getEventType()).toBe("case_created");
    expect(result.events[1].getEventType()).toBe("appeal_submitted");
  });

  it("isolates one resident's history from another resident", async () => {
    records.push(
      buildEvent({ id: "event-a", residentId: "resident-001" }),
      buildEvent({ id: "event-b", residentId: "resident-002" })
    );

    const result = await service.getResidentTimeline(
      {
        residentId: "resident-001"
      },
      buildContext()
    );

    expect(result.events).toHaveLength(1);
    expect(result.events[0].getResidentId()).toBe("resident-001");
  });

  it("filters events by related case", async () => {
    records.push(
      buildEvent({
        id: "event-a",
        relatedCaseId: "case-001"
      }),
      buildEvent({
        id: "event-b",
        relatedCaseId: "case-002"
      })
    );

    const result = await service.getEventsForRelatedRecord(
      "resident-001",
      "case-001",
      buildContext()
    );

    expect(result).toHaveLength(1);
    expect(result[0].getId()).toBe("event-a");
  });

  it("prevents access when authorization fails", async () => {
    authorizeAccess.mockResolvedValue(false);

    await expect(
      service.getResidentTimeline(
        { residentId: "resident-001" },
        buildContext()
      )
    ).rejects.toThrow("not authorized");
  });

  it("keeps internal events out of resident history", async () => {
    records.push(
      buildEvent({
        id: "public-event",
        visibility: "resident"
      }),
      buildEvent({
        id: "private-event",
        visibility: "internal_only"
      })
    );

    const result = await service.getResidentTimeline(
      { residentId: "resident-001" },
      buildContext()
    );

    expect(result.events).toHaveLength(1);
    expect(result.events[0].getId()).toBe("public-event");
  });

  it("allows authorized staff to retrieve permitted internal events", async () => {
    records.push(
      buildEvent({
        id: "public-event",
        visibility: "resident"
      }),
      buildEvent({
        id: "internal-event",
        visibility: "internal_only"
      })
    );

    const staffContext = buildContext({
      requesterId: "staff-001",
      role: "case_coordinator",
      isResidentOwner: false,
      hasAuthorizedRelationship: true,
      hasInternalTimelinePermission: true
    });

    const result = await service.getResidentTimeline(
      { residentId: "resident-001" },
      staffContext
    );

    expect(result.events).toHaveLength(2);
  });

  it("prevents an unauthorized advocate from accessing records", async () => {
    const advocateContext = buildContext({
      requesterId: "advocate-001",
      role: "authorized_advocate",
      isResidentOwner: false,
      hasAuthorizedRelationship: false
    });

    await expect(
      service.getResidentTimeline(
        { residentId: "resident-001" },
        advocateContext
      )
    ).rejects.toThrow("authorized resident relationship");
  });

  it("prevents duplicate event identifiers", async () => {
    const input = {
      id: "duplicate-event",
      residentId: "resident-001",
      eventType: "case_created" as const,
      title: "Case opened",
      description: "Case opened.",
      sourceSystem: "BEAST",
      actorType: "system" as const,
      visibility: "resident" as const
    };

    await service.recordEvent(input, buildContext());

    await expect(
      service.recordEvent(input, buildContext())
    ).rejects.toThrow("already exists");
  });

  it("supports date-filtered timeline retrieval", async () => {
    records.push(
      buildEvent({
        id: "old-event",
        occurredAt: new Date("2026-11-01T09:00:00Z")
      }),
      buildEvent({
        id: "new-event",
        occurredAt: new Date("2026-12-10T09:00:00Z")
      })
    );

    const result = await service.getResidentTimeline(
      {
        residentId: "resident-001",
        fromDate: new Date("2026-12-01T00:00:00Z"),
        limit: 25
      },
      buildContext()
    );

    expect(result.events).toHaveLength(1);
    expect(result.events[0].getId()).toBe("new-event");
  });
});
