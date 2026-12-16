
/**
 * BEAST Resident Rights and Resolution Engine
 * Centralized Data Validation
 */

import { z } from "zod";

const identifierSchema = z
  .string()
  .uuid("A valid identifier is required.");

const emailSchema = z
  .string()
  .trim()
  .email("A valid email address is required.")
  .max(254);

const phoneSchema = z
  .string()
  .trim()
  .regex(
    /^\+?[1-9]\d{7,14}$/,
    "A valid international phone number is required."
  );

const nonEmptyText = (maximum: number) =>
  z.string().trim().min(1).max(maximum);

export const residentCreateSchema = z.object({
  firstName: nonEmptyText(100),
  lastName: nonEmptyText(100),
  email: emailSchema.optional(),
  phone: phoneSchema.optional(),
  preferredLanguage: z.string().trim().min(2).max(35).default("en"),
  accessibilityRequirements: z.array(z.string().trim().max(200)).max(20).default([])
}).strict();

export const caseCreateSchema = z.object({
  residentId: identifierSchema,
  title: nonEmptyText(200),
  description: nonEmptyText(5000),
  category: z.enum([
    "benefits",
    "housing",
    "healthcare",
    "utilities",
    "family_stability",
    "administrative",
    "other"
  ]),
  priority: z.enum([
    "low",
    "normal",
    "high",
    "urgent",
    "critical"
  ]).default("normal"),
  assignedTo: identifierSchema.optional(),
  dueDate: z.coerce.date().optional()
}).strict();

export const appealCreateSchema = z.object({
  caseId: identifierSchema,
  decisionReference: nonEmptyText(150),
  decisionDate: z.coerce.date(),
  appealReason: nonEmptyText(5000),
  requestedOutcome: nonEmptyText(3000),
  supportingDocumentIds: z.array(identifierSchema).max(50).default([])
}).strict();

export const complaintCreateSchema = z.object({
  residentId: identifierSchema,
  subject: nonEmptyText(200),
  description: nonEmptyText(5000),
  category: z.enum([
    "service_delay",
    "communication",
    "administrative_error",
    "accessibility",
    "privacy",
    "staff_conduct",
    "other"
  ]),
  requestedResolution: nonEmptyText(3000)
}).strict();

export const documentMetadataSchema = z.object({
  ownerId: identifierSchema,
  caseId: identifierSchema.optional(),
  appealId: identifierSchema.optional(),
  complaintId: identifierSchema.optional(),
  originalFilename: nonEmptyText(255),
  mimeType: z.enum([
    "application/pdf",
    "image/jpeg",
    "image/png",
    "text/plain",
    "application/vnd.openxmlformats-officedocument.wordprocessingml.document"
  ]),
  sizeBytes: z.number().int().positive().max(20 * 1024 * 1024),
  checksum: z.string().regex(/^[a-f0-9]{64}$/i)
}).strict();

export const consentCreateSchema = z.object({
  residentId: identifierSchema,
  purpose: nonEmptyText(500),
  authorizedPartyId: identifierSchema.optional(),
  dataCategories: z.array(
    z.enum([
      "identity",
      "contact",
      "case",
      "appeal",
      "complaint",
      "documents",
      "health_related"
    ])
  ).min(1).max(7),
  expiresAt: z.coerce.date().optional()
}).strict();

export const paginationSchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(25)
});

export const identifierParamsSchema = z.object({
  id: identifierSchema
});

export type ResidentCreateInput =
  z.infer<typeof residentCreateSchema>;

export type CaseCreateInput =
  z.infer<typeof caseCreateSchema>;

export type AppealCreateInput =
  z.infer<typeof appealCreateSchema>;

export type ComplaintCreateInput =
  z.infer<typeof complaintCreateSchema>;

export type DocumentMetadataInput =
  z.infer<typeof documentMetadataSchema>;

export type ConsentCreateInput =
  z.infer<typeof consentCreateSchema>;

export type PaginationInput =
  z.infer<typeof paginationSchema>;
