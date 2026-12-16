
/**
 * BEAST Resident Rights and Resolution Engine
 * Role-Based Access Control
 */

export const ROLES = Object.freeze({
  RESIDENT: "resident",
  AUTHORIZED_ADVOCATE: "authorized_advocate",
  CASE_COORDINATOR: "case_coordinator",
  APPEALS_SPECIALIST: "appeals_specialist",
  COMPLAINTS_OFFICER: "complaints_officer",
  SUPERVISOR: "supervisor",
  COMPLIANCE_AUDITOR: "compliance_auditor",
  SYSTEM_ADMINISTRATOR: "system_administrator"
} as const);

export const PERMISSIONS = Object.freeze({
  RESIDENT_READ_OWN_PROFILE: "resident:read_own_profile",
  RESIDENT_UPDATE_OWN_PROFILE: "resident:update_own_profile",

  CASE_CREATE: "case:create",
  CASE_READ_OWN: "case:read_own",
  CASE_READ_ASSIGNED: "case:read_assigned",
  CASE_UPDATE_ASSIGNED: "case:update_assigned",
  CASE_ASSIGN: "case:assign",
  CASE_CLOSE: "case:close",

  APPEAL_CREATE: "appeal:create",
  APPEAL_READ_OWN: "appeal:read_own",
  APPEAL_READ_ASSIGNED: "appeal:read_assigned",
  APPEAL_UPDATE: "appeal:update",
  APPEAL_SUBMIT: "appeal:submit",
  APPEAL_RECORD_OUTCOME: "appeal:record_outcome",

  COMPLAINT_CREATE: "complaint:create",
  COMPLAINT_READ_OWN: "complaint:read_own",
  COMPLAINT_READ_ASSIGNED: "complaint:read_assigned",
  COMPLAINT_INVESTIGATE: "complaint:investigate",
  COMPLAINT_RESOLVE: "complaint:resolve",

  DOCUMENT_UPLOAD: "document:upload",
  DOCUMENT_READ_OWN: "document:read_own",
  DOCUMENT_READ_AUTHORIZED: "document:read_authorized",
  DOCUMENT_VERIFY: "document:verify",

  CONSENT_GRANT: "consent:grant",
  CONSENT_REVOKE: "consent:revoke",
  CONSENT_READ: "consent:read",

  AUDIT_READ: "audit:read",
  REPORT_READ: "report:read",
  REPORT_EXPORT: "report:export",

  USER_MANAGE: "user:manage",
  ROLE_MANAGE: "role:manage",
  SYSTEM_CONFIGURE: "system:configure"
} as const);

export type Role = (typeof ROLES)[keyof typeof ROLES];

export type Permission =
  (typeof PERMISSIONS)[keyof typeof PERMISSIONS];

const rolePermissions: Record<Role, readonly Permission[]> = {
  [ROLES.RESIDENT]: [
    PERMISSIONS.RESIDENT_READ_OWN_PROFILE,
    PERMISSIONS.RESIDENT_UPDATE_OWN_PROFILE,
    PERMISSIONS.CASE_CREATE,
    PERMISSIONS.CASE_READ_OWN,
    PERMISSIONS.APPEAL_CREATE,
    PERMISSIONS.APPEAL_READ_OWN,
    PERMISSIONS.APPEAL_SUBMIT,
    PERMISSIONS.COMPLAINT_CREATE,
    PERMISSIONS.COMPLAINT_READ_OWN,
    PERMISSIONS.DOCUMENT_UPLOAD,
    PERMISSIONS.DOCUMENT_READ_OWN,
    PERMISSIONS.CONSENT_GRANT,
    PERMISSIONS.CONSENT_REVOKE,
    PERMISSIONS.CONSENT_READ
  ],

  [ROLES.AUTHORIZED_ADVOCATE]: [
    PERMISSIONS.RESIDENT_READ_OWN_PROFILE,
    PERMISSIONS.CASE_READ_OWN,
    PERMISSIONS.APPEAL_READ_OWN,
    PERMISSIONS.COMPLAINT_READ_OWN,
    PERMISSIONS.DOCUMENT_READ_OWN,
    PERMISSIONS.CONSENT_READ
  ],

  [ROLES.CASE_COORDINATOR]: [
    PERMISSIONS.CASE_READ_ASSIGNED,
    PERMISSIONS.CASE_UPDATE_ASSIGNED,
    PERMISSIONS.CASE_ASSIGN,
    PERMISSIONS.DOCUMENT_READ_AUTHORIZED,
    PERMISSIONS.DOCUMENT_VERIFY,
    PERMISSIONS.CONSENT_READ
  ],

  [ROLES.APPEALS_SPECIALIST]: [
    PERMISSIONS.APPEAL_READ_ASSIGNED,
    PERMISSIONS.APPEAL_UPDATE,
    PERMISSIONS.APPEAL_RECORD_OUTCOME,
    PERMISSIONS.DOCUMENT_READ_AUTHORIZED,
    PERMISSIONS.CONSENT_READ
  ],

  [ROLES.COMPLAINTS_OFFICER]: [
    PERMISSIONS.COMPLAINT_READ_ASSIGNED,
    PERMISSIONS.COMPLAINT_INVESTIGATE,
    PERMISSIONS.COMPLAINT_RESOLVE,
    PERMISSIONS.DOCUMENT_READ_AUTHORIZED,
    PERMISSIONS.CONSENT_READ
  ],

  [ROLES.SUPERVISOR]: [
    PERMISSIONS.CASE_READ_ASSIGNED,
    PERMISSIONS.CASE_UPDATE_ASSIGNED,
    PERMISSIONS.CASE_ASSIGN,
    PERMISSIONS.CASE_CLOSE,
    PERMISSIONS.APPEAL_READ_ASSIGNED,
    PERMISSIONS.APPEAL_UPDATE,
    PERMISSIONS.COMPLAINT_READ_ASSIGNED,
    PERMISSIONS.COMPLAINT_INVESTIGATE,
    PERMISSIONS.COMPLAINT_RESOLVE,
    PERMISSIONS.REPORT_READ
  ],

  [ROLES.COMPLIANCE_AUDITOR]: [
    PERMISSIONS.AUDIT_READ,
    PERMISSIONS.REPORT_READ
  ],

  [ROLES.SYSTEM_ADMINISTRATOR]: [
    PERMISSIONS.USER_MANAGE,
    PERMISSIONS.ROLE_MANAGE,
    PERMISSIONS.SYSTEM_CONFIGURE,
    PERMISSIONS.REPORT_READ,
    PERMISSIONS.REPORT_EXPORT
  ]
};

export function getPermissionsForRole(
  role: Role
): readonly Permission[] {
  return rolePermissions[role] ?? [];
}

export function hasPermission(
  role: Role,
  permission: Permission
): boolean {
  return getPermissionsForRole(role).includes(permission);
}

export function hasAnyPermission(
  role: Role,
  permissions: readonly Permission[]
): boolean {
  return permissions.some((permission) =>
    hasPermission(role, permission)
  );
}

export function hasAllPermissions(
  role: Role,
  permissions: readonly Permission[]
): boolean {
  return permissions.every((permission) =>
    hasPermission(role, permission)
  );
}

export function getAllRoles(): readonly Role[] {
  return Object.values(ROLES);
}

export function getAllPermissions(): readonly Permission[] {
  return Object.values(PERMISSIONS);
}
