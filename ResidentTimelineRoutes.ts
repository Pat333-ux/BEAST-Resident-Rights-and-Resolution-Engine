
import { Router } from "express";

import {
  ResidentTimelineController
} from "../controllers/ResidentTimelineController.js";

export interface ResidentTimelineRouteDependencies {
  controller: ResidentTimelineController;

  /**
   * Authentication middleware must establish the
   * authenticated user identity.
   */
  authenticate: (
    req: any,
    res: any,
    next: any
  ) => void;

  /**
   * Loads and verifies resident-specific access context.
   * Must use trusted server-side authorization records.
   */
  authorizeResidentAccess: (
    req: any,
    res: any,
    next: any
  ) => void;

  /**
   * Restricts event creation to trusted platform services
   * and authorized staff workflows.
   */
  authorizeTimelineEventCreation: (
    req: any,
    res: any,
    next: any
  ) => void;

  /**
   * Applies request validation and rate limiting.
   */
  validateTimelineRequest: (
    req: any,
    res: any,
    next: any
  ) => void;
}

export function createResidentTimelineRoutes(
  dependencies: ResidentTimelineRouteDependencies
): Router {
  const router = Router();

  const {
    controller,
    authenticate,
    authorizeResidentAccess,
    authorizeTimelineEventCreation,
    validateTimelineRequest
  } = dependencies;

  router.get(
    "/residents/:residentId/timeline",
    authenticate,
    authorizeResidentAccess,
    validateTimelineRequest,
    controller.getResidentTimeline
  );

  router.get(
    "/residents/:residentId/timeline/records/:recordId",
    authenticate,
    authorizeResidentAccess,
    validateTimelineRequest,
    controller.getRelatedRecordEvents
  );

  router.post(
    "/residents/:residentId/timeline/events",
    authenticate,
    authorizeResidentAccess,
    authorizeTimelineEventCreation,
    validateTimelineRequest,
    controller.createTimelineEvent
  );

  return router;
}
