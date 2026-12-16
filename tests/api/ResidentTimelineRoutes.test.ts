
import express, {
  Express,
  Request,
  Response,
  NextFunction,
} from "express";

import request from "supertest";
import { describe, it, expect, vi, beforeEach } from "vitest";

import {
  ResidentTimelineRoutes,
} from "../../src/api/routes/ResidentTimelineRoutes.js";

describe("ResidentTimelineRoutes", () => {
  let app: Express;

  const controller = {
    getResidentTimeline: vi.fn(
      async (_req: Request, res: Response) => {
        res.status(200).json({
          success: true,
          entries: [],
        });
      }
    ),

    getRelatedRecordEvents: vi.fn(
      async (_req: Request, res: Response) => {
        res.status(200).json({
          success: true,
          events: [],
        });
      }
    ),

    createTimelineEvent: vi.fn(
      async (_req: Request, res: Response) => {
        res.status(201).json({
          success: true,
          message: "Timeline event created.",
        });
      }
    ),
  };

  const authenticate = vi.fn(
    (
      req: Request,
      res: Response,
      next: NextFunction
    ) => {
      const authorization = req.headers.authorization;

      if (authorization !== "Bearer valid-test-token") {
        return res.status(401).json({
          success: false,
          error: "Authentication required.",
        });
      }

      next();
    }
  );

  const authorizeResidentAccess = vi.fn(
    (
      req: Request,
      res: Response,
      next: NextFunction
    ) => {
      const residentId = req.params.residentId;

      if (!residentId || residentId === "unauthorized") {
        return res.status(403).json({
          success: false,
          error: "Resident access denied.",
        });
      }

      next();
    }
  );

  beforeEach(() => {
    vi.clearAllMocks();

    app = express();

    app.use(express.json());

    const routes = new ResidentTimelineRoutes(
      controller as never,
      authenticate,
      authorizeResidentAccess
    );

    app.use("/api/v1", routes.getRouter());

    app.use(
      (
        error: Error,
        _req: Request,
        res: Response,
        _next: NextFunction
      ) => {
        res.status(500).json({
          success: false,
          error: "Internal server error.",
        });
      }
    );
  });

  it("should reject unauthenticated timeline requests", async () => {
    const response = await request(app)
      .get("/api/v1/residents/resident-123/timeline");

    expect(response.status).toBe(401);

    expect(response.body.success).toBe(false);

    expect(controller.getResidentTimeline)
      .not.toHaveBeenCalled();
  });

  it("should reject unauthorized resident access", async () => {
    const response = await request(app)
      .get("/api/v1/residents/unauthorized/timeline")
      .set("Authorization", "Bearer valid-test-token");

    expect(response.status).toBe(403);

    expect(controller.getResidentTimeline)
      .not.toHaveBeenCalled();
  });

  it("should allow an authenticated resident timeline request", async () => {
    const response = await request(app)
      .get("/api/v1/residents/resident-123/timeline")
      .set("Authorization", "Bearer valid-test-token");

    expect(response.status).toBe(200);

    expect(response.body.success).toBe(true);

    expect(controller.getResidentTimeline)
      .toHaveBeenCalledTimes(1);
  });

  it("should retrieve related record timeline events", async () => {
    const response = await request(app)
      .get(
        "/api/v1/residents/resident-123/timeline/records/case-456"
      )
      .set("Authorization", "Bearer valid-test-token");

    expect(response.status).toBe(200);

    expect(response.body.success).toBe(true);

    expect(controller.getRelatedRecordEvents)
      .toHaveBeenCalledTimes(1);
  });

  it("should permit an authenticated timeline event request through the route", async () => {
    const response = await request(app)
      .post(
        "/api/v1/residents/resident-123/timeline/events"
      )
      .set("Authorization", "Bearer valid-test-token")
      .send({
        eventType: "other",
        description: "Test event",
      });

    expect(response.status).toBe(201);

    expect(controller.createTimelineEvent)
      .toHaveBeenCalledTimes(1);
  });

  it("should reject event creation without authentication", async () => {
    const response = await request(app)
      .post(
        "/api/v1/residents/resident-123/timeline/events"
      )
      .send({
        eventType: "other",
        description: "Test event",
      });

    expect(response.status).toBe(401);

    expect(controller.createTimelineEvent)
      .not.toHaveBeenCalled();
  });

  it("should verify resident access middleware is invoked", async () => {
    await request(app)
      .get("/api/v1/residents/resident-123/timeline")
      .set("Authorization", "Bearer valid-test-token");

    expect(authorizeResidentAccess)
      .toHaveBeenCalled();
  });

  it("should reject malformed JSON requests", async () => {
    const response = await request(app)
      .post(
        "/api/v1/residents/resident-123/timeline/events"
      )
      .set("Authorization", "Bearer valid-test-token")
      .set("Content-Type", "application/json")
      .send("{invalid-json");

    expect(response.status).toBe(400);

    expect(controller.createTimelineEvent)
      .not.toHaveBeenCalled();
  });
});
