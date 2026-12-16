
import { COMPLAINT_STATUS, PRIORITY_LEVEL } from "../../config/constants.js";

export type ComplaintStatus =
  (typeof COMPLAINT_STATUS)[keyof typeof COMPLAINT_STATUS];

export type ComplaintPriority =
  (typeof PRIORITY_LEVEL)[keyof typeof PRIORITY_LEVEL];

export type ComplaintCategory =
  | "service_delay"
  | "incorrect_information"
  | "communication_failure"
  | "accessibility_barrier"
  | "application_processing"
  | "benefit_disruption"
  | "staff_conduct"
  | "privacy_concern"
  | "other";

export interface ComplaintResponse {
  id: string;
  responderId: string;
  message: string;
  respondedAt: Date;
  externalReference?: string;
}

export interface ComplaintResolution {
  summary: string;
  resolvedBy: string;
  resolvedAt: Date;
  residentNotified: boolean;
  externalReference?: string;
}

export interface ComplaintProps {
  id: string;
  residentId: string;
  caseId?: string;
  category: ComplaintCategory;
  subject: string;
  description: string;
  requestedResolution: string;
  status?: ComplaintStatus;
  priority?: ComplaintPriority;
  assignedTo?: string;
  organizationName?: string;
  incidentDate?: Date;
  reportedAt?: Date;
  acknowledgedAt?: Date;
  acknowledgmentReference?: string;
  supportingDocumentIds?: string[];
  responses?: ComplaintResponse[];
  resolution?: ComplaintResolution;
  createdAt?: Date;
  updatedAt?: Date;
}

export class Complaint {
  private readonly _id: string;
  private readonly _residentId: string;
  private readonly _caseId?: string;
  private _category: ComplaintCategory;
  private _subject: string;
  private _description: string;
  private _requestedResolution: string;
  private _status: ComplaintStatus;
  private _priority: ComplaintPriority;
  private _assignedTo?: string;
  private _organizationName?: string;
  private _incidentDate?: Date;
  private _reportedAt: Date;
  private _acknowledgedAt?: Date;
  private _acknowledgmentReference?: string;
  private _supportingDocumentIds: string[];
  private _responses: ComplaintResponse[];
  private _resolution?: ComplaintResolution;
  private readonly _createdAt: Date;
  private _updatedAt: Date;

  constructor(props: ComplaintProps) {
    this._id = props.id;
    this._residentId = props.residentId;
    this._caseId = props.caseId;
    this._category = props.category;
    this._subject = props.subject.trim();
    this._description = props.description.trim();
    this._requestedResolution = props.requestedResolution.trim();
    this._status = props.status ?? COMPLAINT_STATUS.OPEN;
    this._priority = props.priority ?? PRIORITY_LEVEL.NORMAL;
    this._assignedTo = props.assignedTo;
    this._organizationName = props.organizationName;
    this._incidentDate = props.incidentDate
      ? this.cloneDate(props.incidentDate)
      : undefined;
    this._reportedAt = props.reportedAt
      ? this.cloneDate(props.reportedAt)
      : new Date();
    this._acknowledgedAt = props.acknowledgedAt
      ? this.cloneDate(props.acknowledgedAt)
      : undefined;
    this._acknowledgmentReference =
      props.acknowledgmentReference;
    this._supportingDocumentIds = [
      ...new Set(props.supportingDocumentIds ?? [])
    ];
    this._responses = (props.responses ?? []).map((response) => ({
      ...response,
      respondedAt: this.cloneDate(response.respondedAt)
    }));
    this._resolution = props.resolution
      ? {
          ...props.resolution,
          resolvedAt: this.cloneDate(props.resolution.resolvedAt)
        }
      : undefined;
    this._createdAt = props.createdAt
      ? this.cloneDate(props.createdAt)
      : new Date();
    this._updatedAt = props.updatedAt
      ? this.cloneDate(props.updatedAt)
      : new Date();

    this.validate();
  }

  private cloneDate(value: Date): Date {
    const date = new Date(value);

    if (Number.isNaN(date.getTime())) {
      throw new Error("Invalid complaint date.");
    }

    return date;
  }

  private validate(): void {
    if (!this._id || !this._residentId) {
      throw new Error(
        "Complaint ID and resident ID are required."
      );
    }

    if (
      !this._subject ||
      !this._description ||
      !this._requestedResolution
    ) {
      throw new Error(
        "Subject, description, and requested resolution are required."
      );
    }

    if (
      this._status === COMPLAINT_STATUS.RESOLVED &&
      !this._resolution
    ) {
      throw new Error(
        "A resolved complaint must include resolution details."
      );
    }
  }

  private ensureEditable(): void {
    if (
      this._status === COMPLAINT_STATUS.RESOLVED ||
      this._status === COMPLAINT_STATUS.CLOSED
    ) {
      throw new Error(
        "A resolved or closed complaint cannot be modified."
      );
    }
  }

  private touch(): void {
    this._updatedAt = new Date();
  }

  get id(): string {
    return this._id;
  }

  get residentId(): string {
    return this._residentId;
  }

  get caseId(): string | undefined {
    return this._caseId;
  }

  get category(): ComplaintCategory {
    return this._category;
  }

  get subject(): string {
    return this._subject;
  }

  get description(): string {
    return this._description;
  }

  get requestedResolution(): string {
    return this._requestedResolution;
  }

  get status(): ComplaintStatus {
    return this._status;
  }

  get priority(): ComplaintPriority {
    return this._priority;
  }

  get assignedTo(): string | undefined {
    return this._assignedTo;
  }

  get organizationName(): string | undefined {
    return this._organizationName;
  }

  get reportedAt(): Date {
    return new Date(this._reportedAt);
  }

  get acknowledgedAt(): Date | undefined {
    return this._acknowledgedAt
      ? new Date(this._acknowledgedAt)
      : undefined;
  }

  get supportingDocumentIds(): string[] {
    return [...this._supportingDocumentIds];
  }

  get responses(): ComplaintResponse[] {
    return this._responses.map((response) => ({
      ...response,
      respondedAt: new Date(response.respondedAt)
    }));
  }

  get resolution(): ComplaintResolution | undefined {
    return this._resolution
      ? {
          ...this._resolution,
          resolvedAt: new Date(this._resolution.resolvedAt)
        }
      : undefined;
  }

  get createdAt(): Date {
    return new Date(this._createdAt);
  }

  get updatedAt(): Date {
    return new Date(this._updatedAt);
  }

  updateDescription(description: string): void {
    this.ensureEditable();

    if (!description.trim()) {
      throw new Error("Complaint description cannot be empty.");
    }

    this._description = description.trim();
    this.touch();
  }

  updateRequestedResolution(resolution: string): void {
    this.ensureEditable();

    if (!resolution.trim()) {
      throw new Error(
        "Requested resolution cannot be empty."
      );
    }

    this._requestedResolution = resolution.trim();
    this.touch();
  }

  assignTo(userId: string): void {
    this.ensureEditable();

    if (!userId.trim()) {
      throw new Error("Assignee ID is required.");
    }

    this._assignedTo = userId;
    this.touch();
  }

  updatePriority(priority: ComplaintPriority): void {
    this.ensureEditable();

    this._priority = priority;
    this.touch();
  }

  acknowledge(reference?: string): void {
    this.ensureEditable();

    if (this._acknowledgedAt) {
      throw new Error(
        "Complaint has already been acknowledged."
      );
    }

    this._acknowledgedAt = new Date();
    this._acknowledgmentReference = reference;
    this._status = COMPLAINT_STATUS.ACKNOWLEDGED;
    this.touch();
  }

  addSupportingDocument(documentId: string): void {
    this.ensureEditable();

    if (!documentId.trim()) {
      throw new Error("Document ID is required.");
    }

    if (!this._supportingDocumentIds.includes(documentId)) {
      this._supportingDocumentIds.push(documentId);
      this.touch();
    }
  }

  addResponse(response: ComplaintResponse): void {
    this.ensureEditable();

    if (
      !response.id.trim() ||
      !response.responderId.trim() ||
      !response.message.trim()
    ) {
      throw new Error(
        "Response ID, responder ID, and message are required."
      );
    }

    this._responses.push({
      ...response,
      respondedAt: this.cloneDate(response.respondedAt)
    });

    this.touch();
  }

  markUnderReview(): void {
    this.ensureEditable();

    this._status = COMPLAINT_STATUS.UNDER_REVIEW;
    this.touch();
  }

  resolve(resolution: ComplaintResolution): void {
    this.ensureEditable();

    if (
      !resolution.summary.trim() ||
      !resolution.resolvedBy.trim()
    ) {
      throw new Error(
        "Resolution summary and resolver ID are required."
      );
    }

    this._resolution = {
      ...resolution,
      resolvedAt: this.cloneDate(resolution.resolvedAt)
    };

    this._status = COMPLAINT_STATUS.RESOLVED;
    this.touch();
  }

  close(): void {
    if (this._status !== COMPLAINT_STATUS.RESOLVED) {
      throw new Error(
        "Only resolved complaints can be closed."
      );
    }

    this._status = COMPLAINT_STATUS.CLOSED;
    this.touch();
  }

  reopen(reason: string): void {
    if (
      this._status !== COMPLAINT_STATUS.RESOLVED &&
      this._status !== COMPLAINT_STATUS.CLOSED
    ) {
      throw new Error(
        "Only resolved or closed complaints can be reopened."
      );
    }

    if (!reason.trim()) {
      throw new Error("A reopening reason is required.");
    }

    this._status = COMPLAINT_STATUS.UNDER_REVIEW;
    this._resolution = undefined;

    this._responses.push({
      id: `reopen-${Date.now()}`,
      responderId: "system",
      message: `Complaint reopened: ${reason.trim()}`,
      respondedAt: new Date()
    });

    this.touch();
  }

  toJSON(): ComplaintProps {
    return {
      id: this._id,
      residentId: this._residentId,
      caseId: this._caseId,
      category: this._category,
      subject: this._subject,
      description: this._description,
      requestedResolution: this._requestedResolution,
      status: this._status,
      priority: this._priority,
      assignedTo: this._assignedTo,
      organizationName: this._organizationName,
      incidentDate: this._incidentDate
        ? new Date(this._incidentDate)
        : undefined,
      reportedAt: this.reportedAt,
      acknowledgedAt: this.acknowledgedAt,
      acknowledgmentReference:
        this._acknowledgmentReference,
      supportingDocumentIds: this.supportingDocumentIds,
      responses: this.responses,
      resolution: this.resolution,
      createdAt: this.createdAt,
      updatedAt: this.updatedAt
    };
  }
}
