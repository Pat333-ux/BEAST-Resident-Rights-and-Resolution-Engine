
# Resident Timeline Security Threat Model

## 1. Document Purpose

This threat model identifies security and privacy risks associated
with the BEAST Resident Timeline subsystem.

The objective is to protect resident information, preserve record
integrity, prevent unauthorized access, and establish accountability
for every operation.

This document is an engineering security plan, not a certification
or independent security assessment.

## 2. Assets Requiring Protection

The following assets require protection:

- Resident identifiers
- Case and application references
- Appeal and complaint records
- Supporting document references
- Consent records
- Timeline events
- Staff and advocate identities
- Authorization relationships
- Internal operational notes
- Audit and security records
- Integration credentials
- Database and encryption keys

## 3. Trust Boundaries

### Boundary A: Resident Interface

Residents submit requests, review timeline entries, and manage
permitted interactions.

Threats:
- Account compromise
- Session theft
- Unauthorized record enumeration
- Malicious input
- Automated abuse

Controls:
- Strong authentication
- Session expiration
- Rate limiting
- Input validation
- Resident-level authorization
- Secure recovery procedures

### Boundary B: Staff and Advocate Interface

Authorized personnel may access records within their assigned scope.

Threats:
- Excessive permissions
- Expired advocate authorization
- Insider misuse
- Cross-organization access

Controls:
- Role-based and relationship-based access
- Least privilege
- Time-limited authorization
- Consent verification
- Access logging
- Periodic permission reviews

### Boundary C: API Layer

The API receives and processes requests from authorized clients.

Threats:
- Forged actor identities
- Manipulated visibility settings
- Injection attacks
- Broken object-level authorization
- Replay attacks
- Denial of service

Controls:
- Server-derived identity
- Server-derived visibility
- Strict request schemas
- Parameterized queries
- Idempotency controls
- Rate limits
- Consistent authorization checks

### Boundary D: Database

The database stores timeline events and related information.

Threats:
- Unauthorized database access
- Event alteration
- Event deletion
- Privilege escalation
- Backup exposure

Controls:
- Least-privilege database accounts
- Encryption at rest
- Restricted network access
- Append-only event controls
- Protected backups
- Database activity monitoring
- Tested recovery procedures

### Boundary E: External Integrations

BEAST may receive events from other authorized services.

Threats:
- Forged integration events
- Compromised service credentials
- Duplicate messages
- Incorrect resident association
- Untrusted external metadata

Controls:
- Authenticated service identities
- Signed requests where appropriate
- Replay protection
- Schema validation
- Source verification
- Idempotency keys
- Integration-specific permissions

## 4. Primary Threat Scenarios

### T-001: Unauthorized Resident Record Access

Scenario:
A user changes a resident identifier in an API request
to access another person's timeline.

Impact:
Exposure of private resident information.

Required controls:
- Object-level authorization on every request.
- Resident ownership verification.
- Relationship and consent verification.
- Negative authorization tests.

### T-002: Forged Timeline Actor

Scenario:
A client submits a request claiming that an event was
created by an agency employee or another privileged actor.

Impact:
False attribution and loss of record integrity.

Required controls:
- Derive actor identity from authenticated server context.
- Reject client-supplied privileged actor fields.
- Record authenticated source identity.
- Protect service-to-service identities.

### T-003: Unauthorized Visibility Escalation

Scenario:
A client attempts to mark an event as internal-only,
or changes a private event to resident-visible.

Impact:
Disclosure or concealment of information.

Required controls:
- Server-controlled visibility policies.
- Role and purpose authorization.
- Immutable visibility history.
- Automated access tests.

### T-004: Timeline Record Manipulation

Scenario:
An attacker attempts to modify or delete an existing event.

Impact:
Loss of historical accountability.

Required controls:
- Append-only database permissions.
- Immutable audit records.
- Controlled administrative correction process.
- Integrity verification.
- Monitored privileged operations.

### T-005: Sensitive Metadata Disclosure

Scenario:
A timeline event contains unnecessary personal,
financial, household, or health-related information.

Impact:
Privacy violation and unnecessary data exposure.

Required controls:
- Metadata allowlists.
- Data minimization.
- Sensitive-field redaction.
- Classification and retention policies.
- Privacy review before new event types are introduced.

### T-006: Compromised Advocate Relationship

Scenario:
An advocate continues accessing records after
authorization has expired or been withdrawn.

Impact:
Unauthorized disclosure.

Required controls:
- Current relationship verification.
- Consent expiration enforcement.
- Immediate withdrawal enforcement.
- Access revocation tests.
- Authorization decision logging.

### T-007: Duplicate or Replayed Events

Scenario:
A network retry or malicious request creates repeated events.

Impact:
Confusing resident history and inaccurate reporting.

Required controls:
- Idempotency keys.
- Unique database constraints.
- Transactional writes.
- Replay windows for signed integrations.

### T-008: Unauthorized Data Export

Scenario:
A user exports timeline information outside
their authorized resident scope.

Impact:
Large-scale disclosure of sensitive records.

Required controls:
- Export-specific permissions.
- Resident-scope filtering.
- Secure download links.
- Expiration of exported files.
- Export audit events.
- Access monitoring.

## 5. Security Design Requirements

Every production release must address:

- Authentication and session security
- Resident-level authorization
- Role and relationship enforcement
- Consent scope enforcement
- Secure data storage
- Encryption key management
- Input and output validation
- Event integrity
- Audit logging
- Backup protection
- Incident response
- Retention and deletion obligations
- Secure integration credentials

## 6. Audit Integrity

Timeline events should be append-only.

Corrections should create a new corrective event
referencing the original event.

The system should preserve:

- Original event identifier
- Corrective event identifier
- Correction reason
- Authorized actor
- Correction timestamp
- Relevant evidence reference

Privileged database operations must be separately
controlled and monitored.

## 7. Privacy and Data Minimization

Timeline events should contain only information
necessary to explain a service action or milestone.

Avoid storing:
- Passwords
- Authentication tokens
- Full payment credentials
- Unnecessary medical details
- Unnecessary Social Security numbers
- Unrestricted document contents

Sensitive source documents should remain in
appropriately protected document storage.

## 8. Monitoring and Incident Response

Security monitoring should identify:

- Repeated authorization failures
- Unusual resident-record access patterns
- Privileged account changes
- Unexpected event deletion attempts
- High-volume exports
- Integration signature failures
- Unusual authentication activity

Incident procedures should include:
1. Detection
2. Containment
3. Investigation
4. Evidence preservation
5. Required notifications
6. Recovery
7. Corrective action
8. Post-incident review

## 9. Required Security Tests

Before production deployment, verify:

- Resident A cannot access Resident B's timeline.
- An expired advocate cannot access records.
- A withdrawn consent relationship is enforced.
- Clients cannot forge actor identities.
- Clients cannot override event visibility.
- Unauthorized users cannot create events.
- Duplicate requests do not create duplicate records.
- Sensitive metadata is rejected or redacted.
- Export operations enforce resident scope.
- Database event modification is restricted.
- Backups can be restored successfully.

## 10. Release Acceptance Criteria

The subsystem must not be considered production-ready
until:

- Authorization tests pass.
- Input validation is enforced.
- Database permissions are reviewed.
- Encryption and key management are implemented.
- Integration authentication is verified.
- Security logging is operational.
- Backup and recovery are tested.
- Privacy and retention requirements are reviewed.
- Independent security testing is completed.

## 11. Governance Principle

Resident information is entrusted to the platform
for service delivery.

Access must be limited to legitimate, authorized
purposes.

Transparency must never become an excuse for
unrestricted disclosure.

Accountability must be preserved without sacrificing
resident privacy.
