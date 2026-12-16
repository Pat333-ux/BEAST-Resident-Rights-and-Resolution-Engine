
import { z } from "zod";

const identifierSchema = z
  .string()
  .trim()
  .min(1)
  .max(128);

const eventTypeSchema = z.enum([
  "case_created",
  "case_updated",
  "status_changed",
  "document_uploaded",
  "document_reviewed",
  "appeal_submitted",
  "appeal_acknowledged",
  "hearing_scheduled",
  "complaint_submitted",
  "complaint_acknowledged",
  "resolution_proposed",
  "resolution_updated",
  "resolution_completed",
  "notification_sent",
  "service_referral",
  "consent_granted",
  "consent_withdrawn",
  "other"
]);

const visibilitySchema = z.enum([
  "resident",
  "authorized_staff",
  "internal_only"
]);

const actorTypeSchema = z.enum([
  "resident",
  "staff",
  "agency",
  "system",
  "provider"
]);

const metadataSchema = z
  .record(
    z.string().trim().min(1).max(80),
    z.union([
      z.string().max(500),
      z.number().finite(),
      z.boolean(),
      z.null()
    ])
  )
  .default({})
  .refine(
    (metadata) => Object.keys(metadata).length <= 30,
    "Metadata cannot contain more than 30 entries."
  );

const optionalIdentifierSchema = identifierSchema.optional();

export const createTimelineEventSchema = z
  .object({
    id: identifierSchema,
    residentId: identifierSchema,

    eventType: eventTypeSchema,

    title: z.string().trim().min(1).max(160),
    description: z.string().trim().min(1).max(2000),

    occurredAt: z.coerce.date().optional(),

    sourceSystem: z.string().trim().min(1).max(120),
    sourceRecordId: optionalIdentifierSchema,

    relatedCaseId: optionalIdentifierSchema,
    relatedAppealId: optionalIdentifierSchema,
    relatedComplaintId: optionalIdentifierSchema,
    relatedResolutionId: optionalIdentifierSchema,
    relatedDocumentId: optionalIdentifierSchema,

    actorType: actorTypeSchema,
    actorReference: optionalIdentifierSchema,

    visibility: visibilitySchema,

    metadata: metadataSchema
  })
  .strict();

export const residentTimelineQuerySchema = z
  .object({
    fromDate: z.coerce.date().optional(),
    toDate: z.coerce.date().optional(),

    limit: z.coerce
      .number()
      .int()
      .min(1)
      .max(100)
      .default(25),

    offset: z.coerce
      .number()
      .int()
      .min(0)
      .default(0),

    eventTypes: z
      .union([
        z.string(),
        z.array(z.string())
      ])
      .optional()
  })
  .strict()
  .refine(
    (query) =>
      !query.fromDate ||
      !query.toDate ||
      query.fromDate.getTime() <= query.toDate.getTime(),
    {
      message: "Start date cannot be later than end date.",
      path: ["fromDate"]
    }
  );

export const timelineRecordParamsSchema = z
  .object({
    residentId: identifierSchema,
    recordId: identifierSchema
  })
  .strict();

export const residentTimelineParamsSchema = z
  .object({
    residentId: identifierSchema
  })
  .strict();

export type CreateTimelineEventRequest = z.infer<
  typeof createTimelineEventSchema
>;

export type ResidentTimelineQueryRequest = z.infer<
  typeof residentTimelineQuerySchema
>;

export type TimelineRecordParams = z.infer<
  typeof timelineRecordParamsSchema
>;

/**
 * Validate a timeline event before service processing.
 */
export function validateCreateTimelineEvent(
  input: unknown
): CreateTimelineEventRequest {
  return createTimelineEventSchema.parse(input);
}

/**
 * Validate timeline query filters and pagination.
 */
export function validateResidentTimelineQuery(
  input: unknown
): ResidentTimelineQueryRequest {
  return residentTimelineQuerySchema.parse(input);
}

/**
 * Validate resident and related-record route parameters.
 */
export function validateTimelineRecordParams(
  input: unknown
): TimelineRecordParams {
  return timelineRecordParamsSchema.parse(input);
}
