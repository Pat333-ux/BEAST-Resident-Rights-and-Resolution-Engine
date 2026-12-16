
/**
 * BEAST Resident Rights and Resolution Engine
 * Centralized System Constants
 */

export const SYSTEM = Object.freeze({
  NAME: "BEAST Resident Rights and Resolution Engine",
  VERSION: "1.0.0",
  PLATFORM: "BEAST System 3.0",
  API_VERSION: "v1"
});

export const RESIDENT_STATUS = Object.freeze({
  ACTIVE: "active",
  INACTIVE: "inactive",
  SUSPENDED: "suspended",
  ARCHIVED: "archived"
} as const);

export const CASE_STATUS = Object.freeze({
  OPEN: "open",
  UNDER_REVIEW: "under_review",
  AWAITING_RESIDENT: "awaiting_resident",
  AWAITING_AGENCY: "awaiting_agency",
  ESCALATED: "escalated",
  RESOLVED: "resolved",
  CLOSED: "closed",
  WITHDRAWN: "withdrawn"
} as const);

export const APPEAL_STATUS = Object.freeze({
  DRAFT: "draft",
  SUBMITTED: "submitted",
  RECEIVED: "received",
  UNDER_REVIEW: "under_review",
  HEARING_SCHEDULED: "hearing_scheduled",
  DECISION_PENDING: "decision_pending",
  DECIDED: "decided",
  WITHDRAWN: "withdrawn",
  CLOSED: "closed"
} as const);

export const COMPLAINT_STATUS = Object.freeze({
  RECEIVED: "received",
  ACKNOWLEDGED: "acknowledged",
  INVESTIGATING: "investigating",
  RESPONSE_PENDING: "response_pending",
  RESOLVED: "resolved",
  UNRESOLVED: "unresolved",
  CLOSED: "closed"
} as const);

export const DOCUMENT_STATUS = Object.freeze({
  UPLOADED: "uploaded",
  SCANNING: "scanning",
  VERIFIED: "verified",
  REJECTED: "rejected",
  QUARANTINED: "quarantined",
  ARCHIVED: "archived"
} as const);

export const CONSENT_STATUS = Object.freeze({
  PENDING: "pending",
  GRANTED: "granted",
  DENIED: "denied",
  REVOKED: "revoked",
  EXPIRED: "expired"
} as const);

export const PRIORITY_LEVEL = Object.freeze({
  LOW: "low",
  NORMAL: "normal",
  HIGH: "high",
  URGENT: "urgent",
  CRITICAL: "critical"
} as const);

export const SECURITY_CLASSIFICATION = Object.freeze({
  PUBLIC: "public",
  INTERNAL: "internal",
  CONFIDENTIAL: "confidential",
  RESTRICTED: "restricted"
} as const);

export const AUDIT_EVENT_CATEGORY = Object.freeze({
  AUTHENTICATION: "authentication",
  AUTHORIZATION: "authorization",
  RESIDENT_ACCESS: "resident_access",
  CASE_MANAGEMENT: "case_management",
  APPEAL_MANAGEMENT: "appeal_management",
  COMPLAINT_MANAGEMENT: "complaint_management",
  DOCUMENT_MANAGEMENT: "document_management",
  CONSENT_MANAGEMENT: "consent_management",
  ADMINISTRATIVE_ACTION: "administrative_action",
  SECURITY_EVENT: "security_event",
  SYSTEM_CONFIGURATION: "system_configuration"
} as const);

export const NOTIFICATION_CHANNEL = Object.freeze({
  EMAIL: "email",
  SMS: "sms",
  IN_APP: "in_app",
  MAIL: "mail"
} as const);

export const DEFAULT_LIMITS = Object.freeze({
  PAGE: 1,
  PAGE_SIZE: 25,
  MAX_PAGE_SIZE: 100,
  MAX_DOCUMENT_SIZE_MB: 20,
  MAX_RETRY_ATTEMPTS: 3
});

export const API_ENDPOINTS = Object.freeze({
  HEALTH: "/health",
  RESIDENTS: "/residents",
  CASES: "/cases",
  APPEALS: "/appeals",
  COMPLAINTS: "/complaints",
  DOCUMENTS: "/documents",
  CONSENTS: "/consents",
  AUDIT: "/audit"
});

export type ResidentStatus =
  (typeof RESIDENT_STATUS)[keyof typeof RESIDENT_STATUS];

export type CaseStatus =
  (typeof CASE_STATUS)[keyof typeof CASE_STATUS];

export type AppealStatus =
  (typeof APPEAL_STATUS)[keyof typeof APPEAL_STATUS];

export type ComplaintStatus =
  (typeof COMPLAINT_STATUS)[keyof typeof COMPLAINT_STATUS];

export type ConsentStatus =
  (typeof CONSENT_STATUS)[keyof typeof CONSENT_STATUS];

export type PriorityLevel =
  (typeof PRIORITY_LEVEL)[keyof typeof PRIORITY_LEVEL];
