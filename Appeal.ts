
import { APPEAL_STATUS } from "../../config/constants.js";

export type AppealStatus =
  (typeof APPEAL_STATUS)[keyof typeof APPEAL_STATUS];

export type AppealSubmissionMethod =
  | "online"
  | "mail"
  | "email"
  | "in_person"
  | "phone"
  | "other";

export interface AppealOutcome {
  decision: string;
  explanation: string;
  decidedBy: string;
  decidedAt: Date;
  externalReference?: string;
}

export interface AppealProps {
  id: string;
  caseId: string;
  residentId: string;
  decisionReference: string;
  decisionDate: Date;
  appealReason: string;
  requestedOutcome: string;
  status?: AppealStatus;
  supportingDocumentIds?: string[];
  assignedTo?: string;
  submissionMethod?: AppealSubmissionMethod;
  submittedAt?: Date;
  submissionReference?: string;
  agencyAcknowledgedAt?: Date;
  agencyAcknowledgmentReference?: string;
  officialDeadline?: Date;
  deadlineSource?: string;
  hearingDate?: Date;
  outcome?: AppealOutcome;
  withdrawnAt?: Date;
  withdrawalReason?: string;
  createdAt?: Date;
  updatedAt?: Date;
}

export class Appeal {
  private readonly _id: string;
  private readonly _caseId: string;
  private readonly _residentId: string;
  private _decisionReference: string;
  private _decisionDate: Date;
  private _appealReason: string;
  private _requestedOutcome: string;
  private _status: AppealStatus;
  private _supportingDocumentIds: string[];
  private _assignedTo?: string;
  private _submissionMethod?: AppealSubmissionMethod;
  private _submittedAt?: Date;
  private _submissionReference?: string;
  private _agencyAcknowledgedAt?: Date;
  private _agencyAcknowledgmentReference?: string;
  private _officialDeadline?: Date;
  private _deadlineSource?: string;
  private _hearingDate?: Date;
  private _outcome?: AppealOutcome;
  private _withdrawnAt?: Date;
  private _withdrawalReason?: string;
  private readonly _createdAt: Date;
  private _updatedAt: Date;

  constructor(props: AppealProps) {
    this._id = props.id;
    this._caseId = props.caseId;
    this._residentId = props.residentId;
    this._decisionReference = props.decisionReference.trim();
    this._decisionDate = this.cloneDate(props.decisionDate);
    this._appealReason = props.appealReason.trim();
    this._requestedOutcome = props.requestedOutcome.trim();
    this._status = props.status ?? APPEAL_STATUS.DRAFT;
    this._supportingDocumentIds = [
      ...new Set(props.supportingDocumentIds ?? [])
    ];
    this._assignedTo = props.assignedTo;
    this._submissionMethod = props.submissionMethod;
    this._submittedAt = props.submittedAt
      ? this.cloneDate(props.submittedAt)
      : undefined;
    this._submissionReference = props.submissionReference;
    this._agencyAcknowledgedAt = props.agencyAcknowledgedAt
      ? this.cloneDate(props.agencyAcknowledgedAt)
      : undefined;
    this._agencyAcknowledgmentReference =
      props.agencyAcknowledgmentReference;
    this._officialDeadline = props.officialDeadline
      ? this.cloneDate(props.officialDeadline)
      : undefined;
    this._deadlineSource = props.deadlineSource;
    this._hearingDate = props.hearingDate
      ? this.cloneDate(props.hearingDate)
      : undefined;
    this._outcome = props.outcome
      ? {
          ...props.outcome,
          decidedAt: this.cloneDate(props.outcome.decidedAt)
        }
      : undefined;
    this._withdrawnAt = props.withdrawnAt
      ? this.cloneDate(props.withdrawnAt)
      : undefined;
    this._withdrawalReason = props.withdrawalReason;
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
      throw new Error("Invalid date supplied to appeal.");
    }

    return date;
  }

  private validate(): void {
    if (!this._id || !this._caseId || !this._residentId) {
      throw new Error(
        "Appeal ID, case ID, and resident ID are required."
      );
    }

    if (
      !this._decisionReference ||
      !this._appealReason ||
      !this._requestedOutcome
    ) {
      throw new Error(
        "Decision reference, appeal reason, and requested outcome are required."
      );
    }

    if (
      this._officialDeadline &&
      this._officialDeadline < this._decisionDate
    ) {
      throw new Error(
        "Official appeal deadline cannot precede the decision date."
      );
    }

    if (
      this._status === APPEAL_STATUS.DECIDED &&
      !this._outcome
    ) {
      throw new Error(
        "A decided appeal must include a recorded outcome."
      );
    }

    if (
      this._status === APPEAL_STATUS.WITHDRAWN &&
      !this._withdrawnAt
    ) {
      throw new Error(
        "A withdrawn appeal must include a withdrawal timestamp."
      );
    }
  }

  private ensureEditable(): void {
    if (
      this._status === APPEAL_STATUS.DECIDED ||
      this._status === APPEAL_STATUS.CLOSED ||
      this._status === APPEAL_STATUS.WITHDRAWN
    ) {
      throw new Error(
        "This appeal is in a terminal state and cannot be modified."
      );
    }
  }

  private touch(): void {
    this._updatedAt = new Date();
  }

  get id(): string {
    return this._id;
  }

  get caseId(): string {
    return this._caseId;
  }

  get residentId(): string {
    return this._residentId;
  }

  get decisionReference(): string {
    return this._decisionReference;
  }

  get decisionDate(): Date {
    return new Date(this._decisionDate);
  }

  get appealReason(): string {
    return this._appealReason;
  }

  get requestedOutcome(): string {
    return this._requestedOutcome;
  }

  get status(): AppealStatus {
    return this._status;
  }

  get supportingDocumentIds(): string[] {
    return [...this._supportingDocumentIds];
  }

  get assignedTo(): string | undefined {
    return this._assignedTo;
  }

  get submittedAt(): Date | undefined {
    return this._submittedAt
      ? new Date(this._submittedAt)
      : undefined;
  }

  get agencyAcknowledgedAt(): Date | undefined {
    return this._agencyAcknowledgedAt
      ? new Date(this._agencyAcknowledgedAt)
      : undefined;
  }

  get officialDeadline(): Date | undefined {
    return this._officialDeadline
      ? new Date(this._officialDeadline)
      : undefined;
  }

  get deadlineSource(): string | undefined {
    return this._deadlineSource;
  }

  get hearingDate(): Date | undefined {
    return this._hearingDate
      ? new Date(this._hearingDate)
      : undefined;
  }

  get outcome(): AppealOutcome | undefined {
    return this._outcome
      ? {
          ...this._outcome,
          decidedAt: new Date(this._outcome.decidedAt)
        }
      : undefined;
  }

  get createdAt(): Date {
    return new Date(this._createdAt);
  }

  get updatedAt(): Date {
    return new Date(this._updatedAt);
  }

  updateAppealReason(reason: string): void {
    this.ensureEditable();

    if (!reason.trim()) {
      throw new Error("Appeal reason cannot be empty.");
    }

    this._appealReason = reason.trim();
    this.touch();
  }

  updateRequestedOutcome(requestedOutcome: string): void {
    this.ensureEditable();

    if (!requestedOutcome.trim()) {
      throw new Error("Requested outcome cannot be empty.");
    }

    this._requestedOutcome = requestedOutcome.trim();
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

  setOfficialDeadline(
    deadline: Date,
    source: string
  ): void {
    this.ensureEditable();

    if (!source.trim()) {
      throw new Error(
        "A verified deadline source must be provided."
      );
    }

    const validatedDeadline = this.cloneDate(deadline);

    if (validatedDeadline < this._decisionDate) {
      throw new Error(
        "Official deadline cannot precede the decision date."
      );
    }

    this._officialDeadline = validatedDeadline;
    this._deadlineSource = source.trim();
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

  removeSupportingDocument(documentId: string): void {
    this.ensureEditable();

    this._supportingDocumentIds =
      this._supportingDocumentIds.filter(
        (id) => id !== documentId
      );

    this.touch();
  }

  recordSubmission(
    method: AppealSubmissionMethod,
    submittedAt: Date,
    reference?: string
  ): void {
    this.ensureEditable();

    if (this._submittedAt) {
      throw new Error(
        "A submission has already been recorded."
      );
    }

    this._submissionMethod = method;
    this._submittedAt = this.cloneDate(submittedAt);
    this._submissionReference = reference;
    this._status = APPEAL_STATUS.SUBMITTED;
    this.touch();
  }

  recordAgencyAcknowledgment(
    acknowledgedAt: Date,
    reference?: string
  ): void {
    this.ensureEditable();

    if (!this._submittedAt) {
      throw new Error(
        "Submission must be recorded before acknowledgment."
      );
    }

    if (this._agencyAcknowledgedAt) {
      throw new Error(
        "Agency acknowledgment has already been recorded."
      );
    }

    this._agencyAcknowledgedAt =
      this.cloneDate(acknowledgedAt);

    this._agencyAcknowledgmentReference = reference;
    this._status = APPEAL_STATUS.RECEIVED;
    this.touch();
  }

  scheduleHearing(hearingDate: Date): void {
    this.ensureEditable();

    if (!this._submittedAt) {
      throw new Error(
        "An appeal must be submitted before scheduling a hearing."
      );
    }

    this._hearingDate = this.cloneDate(hearingDate);
    this._status = APPEAL_STATUS.HEARING_SCHEDULED;
    this.touch();
  }

  recordOutcome(outcome: AppealOutcome): void {
    this.ensureEditable();

    if (!outcome.decision.trim()) {
      throw new Error("Outcome decision is required.");
    }

    if (!outcome.explanation.trim()) {
      throw new Error("Outcome explanation is required.");
    }

    if (!outcome.decidedBy.trim()) {
      throw new Error("Decision-maker ID is required.");
    }

    this._outcome = {
      ...outcome,
      decidedAt: this.cloneDate(outcome.decidedAt)
    };

    this._status = APPEAL_STATUS.DECIDED;
    this.touch();
  }

  close(): void {
    if (this._status !== APPEAL_STATUS.DECIDED) {
      throw new Error(
        "Only an appeal with a recorded decision can be closed."
      );
    }

    this._status = APPEAL_STATUS.CLOSED;
    this.touch();
  }

  withdraw(reason: string, withdrawnAt = new Date()): void {
    this.ensureEditable();

    if (!reason.trim()) {
      throw new Error(
        "A withdrawal reason must be provided."
      );
    }

    this._withdrawalReason = reason.trim();
    this._withdrawnAt = this.cloneDate(withdrawnAt);
    this._status = APPEAL_STATUS.WITHDRAWN;
    this.touch();
  }

  isDeadlineApproaching(
    referenceDate = new Date(),
    warningDays = 5
  ): boolean {
    if (!this._officialDeadline) {
      return false;
    }

    if (
      !Number.isFinite(warningDays) ||
      warningDays < 0
    ) {
      throw new Error("Warning days must be a non-negative number.");
    }

    const remaining =
      this._officialDeadline.getTime() -
      referenceDate.getTime();

    const warningWindow =
      warningDays * 24 * 60 * 60 * 1000;

    return remaining >= 0 && remaining <= warningWindow;
  }

  isOverdue(referenceDate = new Date()): boolean {
    if (!this._officialDeadline) {
      return false;
    }

    return (
      referenceDate.getTime() >
      this._officialDeadline.getTime()
    );
  }

  toJSON(): AppealProps {
    return {
      id: this._id,
      caseId: this._caseId,
      residentId: this._residentId,
      decisionReference: this._decisionReference,
      decisionDate: this.decisionDate,
      appealReason: this._appealReason,
      requestedOutcome: this._requestedOutcome,
      status: this._status,
      supportingDocumentIds: this.supportingDocumentIds,
      assignedTo: this._assignedTo,
      submissionMethod: this._submissionMethod,
      submittedAt: this.submittedAt,
      submissionReference: this._submissionReference,
      agencyAcknowledgedAt: this.agencyAcknowledgedAt,
      agencyAcknowledgmentReference:
        this._agencyAcknowledgmentReference,
      officialDeadline: this.officialDeadline,
      deadlineSource: this._deadlineSource,
      hearingDate: this.hearingDate,
      outcome: this.outcome,
      withdrawnAt: this._withdrawnAt
        ? new Date(this._withdrawnAt)
        : undefined,
      withdrawalReason: this._withdrawalReason,
      createdAt: this.createdAt,
      updatedAt: this.updatedAt
    };
  }
}
