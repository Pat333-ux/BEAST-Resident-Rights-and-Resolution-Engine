
import type {
  NextFunction,
  Request,
  Response
} from "express";

export type TimelineAccessAction = "view" | "create";

export interface AuthenticatedTimelineUser {
  id: string;
  role: string;
}

export interface ResidentTimelineAccess {
  residentId: string;
  requesterId: string;
  canView: boolean;
  canCreate: boolean;
  relationship?: string;
}

export interface TimelineAuthorizationService {
  authorize(input: {
    requesterId: string;
    requesterRole: string;
    residentId: string;
    action: TimelineAccessAction;
  }): Promise<{
    allowed: boolean;
    relationship?: string;
  }>;
}

export interface TimelineRequest extends Request {
  user?: AuthenticatedTimelineUser;
  timelineAccess?: ResidentTimelineAccess;
}

export class ResidentTimelineAccessMiddleware {
  constructor(
    private readonly authorizationService: TimelineAuthorizationService
  ) {}

  requireAccess(action: TimelineAccessAction) {
    return async (
      request: TimelineRequest,
      response: Response,
      next: NextFunction
    ): Promise<void> => {
      try {
        const user = request.user;
        const residentId = request.params.residentId;

        if (!user?.id || !user.role) {
          response.status(401).json({
            error: "Authentication required",
            code: "AUTHENTICATION_REQUIRED"
          });
          return;
        }

        if (!residentId) {
          response.status(400).json({
            error: "Resident identifier is required",
            code: "RESIDENT_ID_REQUIRED"
          });
          return;
        }

        const [viewAuthorization, createAuthorization] =
          await Promise.all([
            this.authorizationService.authorize({
              requesterId: user.id,
              requesterRole: user.role,
              residentId,
              action: "view"
            }),
            this.authorizationService.authorize({
              requesterId: user.id,
              requesterRole: user.role,
              residentId,
              action: "create"
            })
          ]);

        const requiredAuthorization =
          action === "view"
            ? viewAuthorization
            : createAuthorization;

        if (!requiredAuthorization.allowed) {
          response.status(403).json({
            error: "You are not authorized to access this resident timeline",
            code: "RESIDENT_TIMELINE_ACCESS_DENIED"
          });
          return;
        }

        request.timelineAccess = {
          residentId,
          requesterId: user.id,
          canView: viewAuthorization.allowed,
          canCreate: createAuthorization.allowed,
          relationship:
            requiredAuthorization.relationship
        };

        next();
      } catch {
        response.status(500).json({
          error: "Unable to verify timeline access",
          code: "TIMELINE_AUTHORIZATION_FAILURE"
        });
      }
    };
  }

  requireViewAccess() {
    return this.requireAccess("view");
  }

  requireCreateAccess() {
    return this.requireAccess("create");
  }
}
