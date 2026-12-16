
/**
 * BEAST Resident Rights and Resolution Engine
 * Centralized Application Error Management
 */

export enum ErrorCode {
  VALIDATION_ERROR = "VALIDATION_ERROR",
  AUTHENTICATION_REQUIRED = "AUTHENTICATION_REQUIRED",
  ACCESS_DENIED = "ACCESS_DENIED",
  RESOURCE_NOT_FOUND = "RESOURCE_NOT_FOUND",
  RESOURCE_CONFLICT = "RESOURCE_CONFLICT",
  CONSENT_REQUIRED = "CONSENT_REQUIRED",
  CONSENT_EXPIRED = "CONSENT_EXPIRED",
  INVALID_WORKFLOW_STATE = "INVALID_WORKFLOW_STATE",
  DEADLINE_CONFLICT = "DEADLINE_CONFLICT",
  DOCUMENT_REJECTED = "DOCUMENT_REJECTED",
  RATE_LIMIT_EXCEEDED = "RATE_LIMIT_EXCEEDED",
  EXTERNAL_SERVICE_ERROR = "EXTERNAL_SERVICE_ERROR",
  DATABASE_ERROR = "DATABASE_ERROR",
  INTERNAL_SERVER_ERROR = "INTERNAL_SERVER_ERROR"
}

const HTTP_STATUS_BY_CODE: Record<ErrorCode, number> = {
  [ErrorCode.VALIDATION_ERROR]: 400,
  [ErrorCode.AUTHENTICATION_REQUIRED]: 401,
  [ErrorCode.ACCESS_DENIED]: 403,
  [ErrorCode.RESOURCE_NOT_FOUND]: 404,
  [ErrorCode.RESOURCE_CONFLICT]: 409,
  [ErrorCode.CONSENT_REQUIRED]: 403,
  [ErrorCode.CONSENT_EXPIRED]: 403,
  [ErrorCode.INVALID_WORKFLOW_STATE]: 422,
  [ErrorCode.DEADLINE_CONFLICT]: 409,
  [ErrorCode.DOCUMENT_REJECTED]: 422,
  [ErrorCode.RATE_LIMIT_EXCEEDED]: 429,
  [ErrorCode.EXTERNAL_SERVICE_ERROR]: 502,
  [ErrorCode.DATABASE_ERROR]: 500,
  [ErrorCode.INTERNAL_SERVER_ERROR]: 500
};

export class ApplicationError extends Error {
  public readonly code: ErrorCode;
  public readonly statusCode: number;
  public readonly details?: Record<string, unknown>;
  public readonly isOperational: boolean;

  constructor(
    code: ErrorCode,
    message: string,
    details?: Record<string, unknown>,
    isOperational = true
  ) {
    super(message);

    this.name = "ApplicationError";
    this.code = code;
    this.statusCode = HTTP_STATUS_BY_CODE[code];
    this.details = details;
    this.isOperational = isOperational;

    Object.setPrototypeOf(this, new.target.prototype);
    Error.captureStackTrace?.(this, ApplicationError);
  }
}

export interface ErrorResponse {
  success: false;
  error: {
    code: ErrorCode;
    message: string;
    details?: Record<string, unknown>;
    requestId?: string;
  };
}

export function createErrorResponse(
  error: unknown,
  requestId?: string
): {
  statusCode: number;
  body: ErrorResponse;
} {
  if (error instanceof ApplicationError) {
    return {
      statusCode: error.statusCode,
      body: {
        success: false,
        error: {
          code: error.code,
          message: error.message,
          ...(error.details ? { details: error.details } : {}),
          ...(requestId ? { requestId } : {})
        }
      }
    };
  }

  return {
    statusCode: 500,
    body: {
      success: false,
      error: {
        code: ErrorCode.INTERNAL_SERVER_ERROR,
        message: "An unexpected error occurred.",
        ...(requestId ? { requestId } : {})
      }
    }
  };
}

export const Errors = {
  validation(message: string, details?: Record<string, unknown>) {
    return new ApplicationError(
      ErrorCode.VALIDATION_ERROR,
      message,
      details
    );
  },

  unauthorized() {
    return new ApplicationError(
      ErrorCode.AUTHENTICATION_REQUIRED,
      "Authentication is required."
    );
  },

  forbidden() {
    return new ApplicationError(
      ErrorCode.ACCESS_DENIED,
      "You are not authorized to perform this action."
    );
  },

  notFound(resource = "Resource") {
    return new ApplicationError(
      ErrorCode.RESOURCE_NOT_FOUND,
      `${resource} was not found.`
    );
  },

  conflict(message: string) {
    return new ApplicationError(
      ErrorCode.RESOURCE_CONFLICT,
      message
    );
  },

  consentRequired() {
    return new ApplicationError(
      ErrorCode.CONSENT_REQUIRED,
      "Valid resident authorization is required."
    );
  },

  consentExpired() {
    return new ApplicationError(
      ErrorCode.CONSENT_EXPIRED,
      "The required authorization has expired."
    );
  },

  invalidWorkflow(message: string) {
    return new ApplicationError(
      ErrorCode.INVALID_WORKFLOW_STATE,
      message
    );
  },

  internal() {
    return new ApplicationError(
      ErrorCode.INTERNAL_SERVER_ERROR,
      "An internal system error occurred.",
      undefined,
      false
    );
  }
};
