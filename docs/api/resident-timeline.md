
# Resident Timeline API

## 1. Purpose

The Resident Timeline API provides an organized, chronological record of
important events associated with a resident's benefits and service journey.

It supports transparency, accountability, and continuity across
authorized service interactions.

The API does not replace agency decisions, official appeal procedures,
administrative hearings, or statutory rights.

## 2. Base Route

/api/v1/residents

## 3. Authentication

Every endpoint requires an authenticated user.

Supported access categories may include:

- Resident
- Authorized advocate
- Case coordinator
- Appeals specialist
- Complaints officer
- Supervisor
- Compliance auditor

A role alone does not grant unrestricted access.

Authorization must verify the requester's actual relationship,
permissions, organizational scope, and applicable consent.

## 4. Retrieve Resident Timeline

GET /api/v1/residents/:residentId/timeline

### Query parameters

| Parameter | Type | Description |
|---|---|---|
| page | integer | Page number |
| pageSize | integer | Maximum records per page |
| startDate | date | Beginning of date range |
| endDate | date | End of date range |
| eventTypes | string | Event-type filter |
| visibility | string | Authorized visibility filter |

### Example response

{
  "entries": [
    {
      "id": "event-001",
      "residentId": "resident-001",
      "eventType": "case_updated",
      "title": "Case status updated",
      "description": "A case status change was recorded.",
      "occurredAt": "2026-12-16T14:30:00.000Z",
      "visibility": "resident"
    }
  ],
  "total": 1,
  "page": 1,
  "pageSize": 20,
  "hasMore": false
}

## 5. Retrieve Related Record Events

GET /api/v1/residents/:residentId/timeline/records/:recordId

Returns timeline events associated with an authorized case,
appeal, complaint, resolution, or other supported record.

The API must verify that the related record belongs to the
requested resident and is within the requester's authorized scope.

## 6. Create Timeline Event

POST /api/v1/residents/:residentId/timeline/events

### Example request

{
  "eventType": "case_updated",
  "title": "Case status updated",
  "description": "The case status was updated."
}

### Server-derived fields

The server, not the client, determines:

- Actor identity
- Actor role
- Event visibility
- Recording timestamp
- Authorization context
- Related-record ownership

Clients must not be permitted to assign themselves privileged
actor identities or internal-only visibility.

### Example response

{
  "id": "event-002",
  "residentId": "resident-001",
  "eventType": "case_updated",
  "title": "Case status updated",
  "created": true
}

## 7. Event Visibility

Supported visibility levels:

| Level | Intended audience |
|---|---|
| resident | Resident and authorized personnel |
| authorized_staff | Personnel with appropriate permissions |
| internal_only | Specifically authorized internal users |

Visibility is enforced by the server and repository query.

## 8. Error Responses

| HTTP status | Meaning |
|---|---|
| 400 | Invalid request |
| 401 | Authentication required |
| 403 | Access denied |
| 404 | Record not found |
| 409 | Duplicate or conflicting event |
| 422 | Validation failure |
| 500 | Internal server error |

Error responses must not expose database credentials,
private records, internal stack traces, or sensitive metadata.

## 9. Security Requirements

- Enforce resident-level authorization.
- Validate request bodies and query parameters.
- Apply consent and relationship restrictions.
- Use parameterized database queries.
- Protect sensitive data in storage and transit.
- Maintain append-only audit records.
- Rate-limit event creation and export operations.
- Prevent unauthorized record enumeration.
- Log security-relevant access attempts.
- Avoid unnecessary personal information in timeline metadata.

## 10. Reliability Requirements

Timeline events should be recorded transactionally with the
underlying business operation whenever possible.

Use database uniqueness constraints or idempotency keys to
prevent duplicate events during retries.

For asynchronous integrations, use a transactional outbox
or equivalent reliable delivery mechanism.

## 11. Integration Boundaries

The timeline may receive verified events from:

- BEAST Public Benefits Modernization Engine
- BEAST Family Stability and Prevention Engine
- Resident Rights and Resolution services
- Appeals and complaints workflows
- Authorized service coordination systems

External systems must not be allowed to submit unverified
claims about agency decisions or resident outcomes.

## 12. Operational Principle

Every timeline entry should answer:

1. What happened?
2. When did it happen?
3. Which authorized actor or system recorded it?
4. Which resident record does it concern?
5. Can the resident see it?
6. What evidence supports it?
7. What action, if any, is required next?

The objective is a transparent, traceable, resident-centered
service history.
