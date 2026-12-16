
import { describe, it, expect, vi, beforeEach } from "vitest";

import {
  ResidentTimelineEvent
} from "../../src/domain/entities/ResidentTimelineEvent.js";

import {
  ResidentTimelineService,
  TimelineAccessContext
} from "../../src/domain/services/ResidentTimelineService.js";

import {
  ResidentTimelineRepository
} from "../../src/domain/repositories/ResidentTimelineRepository.js";

function createEvent(
  overrides: Partial<ConstructorParameters<
    typeof ResidentTimelineEvent
  >[0]> = {}
): ResidentTimelineEvent {
  return new ResidentTimelineEvent({
    id: "event-001",
    residentId: "resident-001",
    eventType: "case_created",
    title: "Administrative case created",
    description: "A new administrative case was opened.",
    occurredAt: new Date("2026-12-01T10:00:00.000Z"),
    recordedAt: new Date("2026-12-01T10:01:00.000Z"),
    sourceSystem: "BEAST-Case-Management",
    sourceRecordId: "case-001",
    relatedCaseId: "case-001",
    actorType: "system",
    visibility: "resident",
    metadata: {
      category: "benefits",
      priority: "normal"
    },
    ...overrides
  });
}

function createContext(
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

describe("ResidentTimelineEvent", () => {
  it("creates a valid timeline event", () => {
    const event = createEvent();

    expect(event.getId()).toBe("event-001");
    expect(event.getResidentId()).toBe("resident-001");
    expect(event.getEventType()).toBe("case_created");
  });

  it("rejects an empty resident identifier", () => {
    expect(() =>
      createEvent({ residentId: " " })
    ).toThrow();
  });

  it("rejects an invalid event date", () => {
    expect(() =>
      createEvent({
        occurredAt: new Date("invalid")
      })
    ).toThrow();
  });

  it("rejects a recorded date before the occurrence date", () => {
    expect(() =>
      createEvent({
        occurredAt: new Date("2026-12-02T10:00:00Z"),
        recordedAt: new Date("2026-12-01T10:00:00Z")
      })
    ).toThrow();
  });

  it("identifies resident-visible events", () => {
    expect(createEvent().isVisibleToResident()).toBe(true);

    expect(
      createEvent({
        visibility: "internal_only"
      }).isVisibleToResident()
    ).toBe(false);
  });

  it("identifies events associated with a record", () => {
    expect(
      createEvent().isAssociatedWith("case-001")
    ).toBe(true);

    expect(
      createEvent().isAssociatedWith("case-999")
    ).toBe(false);
  });

  it("returns independent date objects", () => {
    const event = createEvent();
    const date = event.getOccurredAt();

    date.setFullYear(2035);

    expect(event.getOccurredAt().getFullYear()).toBe(2026);
  });

  it("returns a serialized event with ISO dates", () => {
    const result = createEvent().toJSON();

    expect(result.occurredAt).toBe(
      "2026-12-01T10:00:00.000Z"
    );

    expect(result.recordedAt).toBe(
      "2026-12-01T10:01:00.000Z"
    );
  });
});

describe("ResidentTimelineService", () => {
  let repository: ResidentTimelineRepository;

  let service: ResidentTimelineService;

  let authorizeAccess: ReturnType<typeof vi.fn>;
  let authorizeEventCreation: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    repository = {
      create: vi.fn(async (event) => event),
      findById: vi.fn(async () => null),
      findByResident: vi.fn(async () => ({
        events: [createEvent()],
        total: 1,
        limit: 25,
        offset: 0,
        hasMore: false
      })),
      findByRelatedRecord: vi.fn(async () => [
        createEvent()
      ]),
      exists: vi.fn(async () => false),
      countByResident: vi.fn(async () => 1)
    };

    authorizeAccess = vi.fn(async () => true);
    authorizeEventCreation = vi.fn(async () => true);

    service = new ResidentTimelineService({
      repository,
      authorizeAccess,
      authorizeEventCreation
    });
  });

  it("records an authorized timeline event", async () => {
    const event = await service.recordEvent(
      {
        id: "event-002",
        residentId: "resident-001",
        eventType: "appeal_submitted",
        title: "Appeal submitted",
        description: "An appeal was submitted.",
        sourceSystem: "BEAST-Appeals",
        actorType: "system",
        visibility: "resident"
      },
      createContext()
    );

    expect(event.getId()).toBe("event-002");
    expect(repository.create).toHaveBeenCalledOnce();
  });

  it("rejects unauthorized event creation", async () => {
    authorizeEventCreation.mockResolvedValue(false);

    await expect(
      service.recordEvent(
        {
          id: "event-003",
          residentId: "resident-001",
          eventType: "case_created",
          title: "Case created",
          description: "A case was created.",
          sourceSystem: "BEAST",
          actorType: "system",
          visibility: "resident"
        },
        createContext()
      )
    ).rejects.toThrow("not authorized");

    expect(repository.create).not.toHaveBeenCalled();
  });

  it("rejects duplicate event identifiers", async () => {
    vi.mocked(repository.exists).mockResolvedValue(true);

    await expect(
      service.recordEvent(
        {
          id: "event-001",
          residentId: "resident-001",
          eventType: "case_created",
          title: "Duplicate",
          description: "Duplicate event.",
          sourceSystem: "BEAST",
          actorType: "system",
          visibility: "resident"
        },
        createContext()
      )
    ).rejects.toThrow("already exists");
  });

  it("rejects requests for a different resident", async () => {
    await expect(
      service.getResidentTimeline(
        {
          residentId: "resident-999",
          limit: 25,
          offset: 0
        },
        createContext()
      )
    ).rejects.toThrow("does not match");
  });

  it("rejects unauthorized timeline access", async () => {
    authorizeAccess.mockResolvedValue(false);

    await expect(
      service.getResidentTimeline(
        {
          residentId: "resident-001",
          limit: 25,
          offset: 0
        },
        createContext()
      )
    ).rejects.toThrow("not authorized");
  });

  it("returns resident-visible timeline events", async () => {
    const result = await service.getResidentTimeline(
      {
        residentId: "resident-001",
        limit: 25,
        offset: 0
      },
      createContext()
    );

    expect(result.events).toHaveLength(1);
    expect(result.events[0].isVisibleToResident()).toBe(true);
  });

  it("does not expose internal events to residents", async () => {
    vi.mocked(repository.findByResident).mockResolvedValue({
      events: [
        createEvent({
          id: "internal-001",
          visibility: "internal_only"
        })
      ],
      total: 1,
      limit: 25,
      offset: 0,
      hasMore: false
    });

    const result = await service.getResidentTimeline(
      {
        residentId: "resident-001",
        limit: 25,
        offset: 0
      },
      createContext()
    );

    expect(result.events).toHaveLength(0);
  });

  it("rejects an advocate without an authorized relationship", async () => {
    await expect(
      service.getResidentTimeline(
        {
          residentId: "resident-001"
        },
        createContext({
          role: "authorized_advocate",
          isResidentOwner: false,
          hasAuthorizedRelationship: false
        })
      )
    ).rejects.toThrow("authorized resident relationship");
  });
});
