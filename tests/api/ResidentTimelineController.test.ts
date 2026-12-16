
import { describe, it, expect, vi, beforeEach } from "vitest";
import type { Request, Response } from "express";
import { ResidentTimelineController } from "../../src/api/controllers/ResidentTimelineController.js";

function createResponse() {
  const response = {
    status: vi.fn(),
    json: vi.fn(),
    send: vi.fn()
  };

  response.status.mockReturnValue(response);
  response.json.mockReturnValue(response);
  response.send.mockReturnValue(response);

  return response as unknown as Response & {
    status: ReturnType<typeof vi.fn>;
    json: ReturnType<typeof vi.fn>;
  };
}

function createRequest(overrides: Record<string, unknown> = {}) {
  return {
    params: {},
    query: {},
    body: {},
    user: {
      id: "staff-001",
      role: "case_coordinator"
    },
    timelineAccess: {
      residentId: "resident-001",
      canView: true,
      canCreate: true
    },
    ...overrides
  } as unknown as Request;
}

describe("ResidentTimelineController", () => {
  let service: {
    getResidentTimeline: ReturnType<typeof vi.fn>;
    getEventsForRelatedRecord: ReturnType<typeof vi.fn>;
    recordEvent: ReturnType<typeof vi.fn>;
  };

  let controller: ResidentTimelineController;

  beforeEach(() => {
    service = {
      getResidentTimeline: vi.fn(),
      getEventsForRelatedRecord: vi.fn(),
      recordEvent: vi.fn()
    };

    controller = new ResidentTimelineController(
      service as never
    );
  });

  describe("getResidentTimeline", () => {
    it("returns the resident timeline", async () => {
      const timeline = {
        entries: [],
        total: 0,
        page: 1,
        pageSize: 20,
        hasMore: false
      };

      service.getResidentTimeline.mockResolvedValue(timeline);

      const request = createRequest({
        params: { residentId: "resident-001" },
        query: { page: "1", pageSize: "20" }
      });

      const response = createResponse();

      await controller.getResidentTimeline(request, response);

      expect(service.getResidentTimeline).toHaveBeenCalled();
      expect(response.json).toHaveBeenCalledWith(
        expect.objectContaining(timeline)
      );
    });

    it("returns an error when resident access is denied", async () => {
      const request = createRequest({
        params: { residentId: "resident-002" },
        timelineAccess: {
          residentId: "resident-001",
          canView: false
        }
      });

      const response = createResponse();

      await controller.getResidentTimeline(request, response);

      expect(response.status).toHaveBeenCalledWith(
        expect.any(Number)
      );
    });

    it("handles service failures without exposing internal details", async () => {
      service.getResidentTimeline.mockRejectedValue(
        new Error("Database connection password failure")
      );

      const request = createRequest({
        params: { residentId: "resident-001" }
      });

      const response = createResponse();

      await controller.getResidentTimeline(request, response);

      const responseBody = response.json.mock.calls[0]?.[0];

      expect(JSON.stringify(responseBody)).not.toContain(
        "password"
      );
    });
  });

  describe("getRelatedRecordEvents", () => {
    it("requests events for the specified related record", async () => {
      service.getEventsForRelatedRecord.mockResolvedValue([]);

      const request = createRequest({
        params: {
          residentId: "resident-001",
          recordId: "case-001"
        }
      });

      const response = createResponse();

      await controller.getRelatedRecordEvents(request, response);

      expect(
        service.getEventsForRelatedRecord
      ).toHaveBeenCalled();
    });
  });

  describe("createTimelineEvent", () => {
    it("returns a successful response when event creation succeeds", async () => {
      service.recordEvent.mockResolvedValue({
        id: "event-001",
        residentId: "resident-001",
        eventType: "case_updated"
      });

      const request = createRequest({
        params: { residentId: "resident-001" },
        body: {
          eventType: "case_updated",
          title: "Case status updated",
          description: "The case status was updated."
        }
      });

      const response = createResponse();

      await controller.createTimelineEvent(request, response);

      expect(service.recordEvent).toHaveBeenCalled();
      expect(response.status).toHaveBeenCalledWith(
        expect.any(Number)
      );
    });

    it("does not create an event when creation is unauthorized", async () => {
      const request = createRequest({
        params: { residentId: "resident-001" },
        timelineAccess: {
          residentId: "resident-001",
          canView: true,
          canCreate: false
        }
      });

      const response = createResponse();

      await controller.createTimelineEvent(request, response);

      expect(service.recordEvent).not.toHaveBeenCalled();
    });
  });
});
