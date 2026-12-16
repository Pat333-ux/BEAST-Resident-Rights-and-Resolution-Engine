
export type ResolutionStatus =
  | "proposed"
  | "pending_approval"
  | "approved"
  | "in_progress"
  | "completed"
  | "rejected"
  | "cancelled"
  | "reopened";

export type ResolutionType =
  | "information_correction"
  | "document_recovery"
  | "case_reassessment"
  | "agency_follow_up"
  | "service_referral"
  | "benefit_reinstatement_request"
  | "payment_review_request"
  | "accessibility_accommodation"
  | "formal_appeal_support"
  | "other";

export interface ResolutionAction {
  id: string;
  description: string;
  assignedTo?: string;
  completed: boolean;
  completedAt?: Date;
  evidenceReference?: string;
}

export interface ResolutionApproval {
  reviewerId: string;
  approved: boolean;
  reviewedAt: Date;
  comments?: string;
}

export interface ResolutionProps {
  id: string;
  residentId: string;
  caseId?: string;
  complaintId?: string;
  appealId?: string;
  title: string;
  description: string;
  resolutionType: ResolutionType;
  status?: ResolutionStatus;
  proposedBy: string;
  assignedTo?: string;
  targetDate?: Date;
  actions?: ResolutionAction[];
  approval?: ResolutionApproval;
  completionSummary?: string;
  completedAt?: Date;
  createdAt?: Date;
  updatedAt?: Date;
}

export class Resolution {
  private readonly _id: string;
  private readonly _residentId: string;
  private readonly _caseId?: string;
  private readonly _complaintId?: string;
  private readonly _appealId?: string;
  private _title: string;
  private _description: string;
  private readonly _resolutionType: ResolutionType;
  private _status: ResolutionStatus;
  private readonly _proposedBy: string;
  private _assignedTo?: string;
  private _targetDate?: Date;
  private _actions: ResolutionAction[];
  private _approval?: ResolutionApproval;
  private _completionSummary?: string;
  private _completedAt?: Date;
  private readonly _createdAt: Date;
  private _updatedAt: Date;

  constructor(props: ResolutionProps) {
    this._id = props.id;
    this._residentId = props.residentId;
    this._caseId = props.caseId;
    this._complaintId = props.complaintId;
    this._appealId = props.appealId;
    this._title = props.title.trim();
    this._description = props.description.trim();
    this._resolutionType = props.resolutionType;
    this._status = props.status ?? "proposed";
    this._proposedBy = props.proposedBy;
    this._assignedTo = props.assignedTo;
    this._targetDate = props.targetDate
      ? this.cloneDate(props.targetDate)
      : undefined;
    this._actions = (props.actions ?? []).map((action) => ({
      ...action,
      completedAt: action.completedAt
        ? this.cloneDate(action.completedAt)
        : undefined
    }));
    this._approval = props.approval
      ? {
          ...props.approval,
          reviewedAt: this.cloneDate(props.approval.reviewedAt)
        }
      : undefined;
    this._completionSummary = props.completionSummary;
    this._completedAt = props.completedAt
      ? this.cloneDate(props.completedAt)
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
      throw new Error("Invalid resolution date.");
    }

    return date;
  }

  private validate(): void {
    if (
      !this._id ||
      !this._residentId ||
      !this._proposedBy
    ) {
      throw new Error(
        "Resolution ID, resident ID, and proposer ID are required."
      );
    }

    if (!this._title || !this._description) {
      throw new Error(
        "Resolution title and description are required."
      );
    }

    if (
      this._status === "completed" &&
      (!this._completedAt || !this._completionSummary?.trim())
    ) {
      throw new Error(
        "Completed resolutions require a completion date and summary."
      );
    }

    if (
      this._status === "approved" &&
      (!this._approval || !this._approval.approved)
    ) {
      throw new Error(
        "Approved resolutions require an approval record."
      );
    }
  }

  private ensureModifiable(): void {
    if (
      this._status === "completed" ||
      this._status === "cancelled"
    ) {
      throw new Error(
        "Completed or cancelled resolutions cannot be modified."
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

  get complaintId(): string | undefined {
    return this._complaintId;
  }

  get appealId(): string | undefined {
    return this._appealId;
  }

  get title(): string {
    return this._title;
  }

  get description(): string {
    return this._description;
  }

  get resolutionType(): ResolutionType {
    return this._resolutionType;
  }

  get status(): ResolutionStatus {
    return this._status;
  }

  get assignedTo(): string | undefined {
    return this._assignedTo;
  }

  get targetDate(): Date | undefined {
    return this._targetDate
      ? new Date(this._targetDate)
      : undefined;
  }

  get actions(): ResolutionAction[] {
    return this._actions.map((action) => ({
      ...action,
      completedAt: action.completedAt
        ? new Date(action.completedAt)
        : undefined
    }));
  }

  get approval(): ResolutionApproval | undefined {
    return this._approval
      ? {
          ...this._approval,
          reviewedAt: new Date(this._approval.reviewedAt)
        }
      : undefined;
  }

  get completedAt(): Date | undefined {
    return this._completedAt
      ? new Date(this._completedAt)
      : undefined;
  }

  get createdAt(): Date {
    return new Date(this._createdAt);
  }

  get updatedAt(): Date {
    return new Date(this._updatedAt);
  }

  updateDescription(description: string): void {
    this.ensureModifiable();

    if (!description.trim()) {
      throw new Error(
        "Resolution description cannot be empty."
      );
    }

    this._description = description.trim();
    this.touch();
  }

  assignTo(userId: string): void {
    this.ensureModifiable();

    if (!userId.trim()) {
      throw new Error("Assignee ID is required.");
    }

    this._assignedTo = userId;
    this.touch();
  }

  setTargetDate(targetDate: Date): void {
    this.ensureModifiable();

    this._targetDate = this.cloneDate(targetDate);
    this.touch();
  }

  addAction(action: ResolutionAction): void {
    this.ensureModifiable();

    if (
      !action.id.trim() ||
      !action.description.trim()
    ) {
      throw new Error(
        "Action ID and description are required."
      );
    }

    if (this._actions.some((item) => item.id === action.id)) {
      throw new Error("Action ID already exists.");
    }

    this._actions.push({
      ...action,
      completed: false,
      completedAt: undefined
    });

    this.touch();
  }

  completeAction(
    actionId: string,
    evidenceReference?: string
  ): void {
    this.ensureModifiable();

    const action = this._actions.find(
      (item) => item.id === actionId
    );

    if (!action) {
      throw new Error("Resolution action not found.");
    }

    if (action.completed) {
      throw new Error(
        "Resolution action is already completed."
      );
    }

    action.completed = true;
    action.completedAt = new Date();
    action.evidenceReference = evidenceReference;

    this.touch();
  }

  submitForApproval(): void {
    this.ensureModifiable();

    if (this._status !== "proposed") {
      throw new Error(
        "Only proposed resolutions can be submitted for approval."
      );
    }

    this._status = "pending_approval";
    this.touch();
  }

  recordApproval(approval: ResolutionApproval): void {
    this.ensureModifiable();

    if (this._status !== "pending_approval") {
      throw new Error(
        "Resolution must be pending approval."
      );
    }

    if (!approval.reviewerId.trim()) {
      throw new Error("Reviewer ID is required.");
    }

    this._approval = {
      ...approval,
      reviewedAt: this.cloneDate(approval.reviewedAt)
    };

    this._status = approval.approved
      ? "approved"
      : "rejected";

    this.touch();
  }

  startImplementation(): void {
    if (this._status !== "approved") {
      throw new Error(
        "Only approved resolutions can enter implementation."
      );
    }

    this._status = "in_progress";
    this.touch();
  }

  complete(
    completionSummary: string,
    completedAt = new Date()
  ): void {
    this.ensureModifiable();

    if (this._status !== "in_progress") {
      throw new Error(
        "Only resolutions in progress can be completed."
      );
    }

    if (!completionSummary.trim()) {
      throw new Error(
        "Completion summary is required."
      );
    }

    this._completionSummary = completionSummary.trim();
    this._completedAt = this.cloneDate(completedAt);
    this._status = "completed";

    this.touch();
  }

  cancel(reason: string): void {
    this.ensureModifiable();

    if (!reason.trim()) {
      throw new Error("Cancellation reason is required.");
    }

    this._description =
      `${this._description}\nCancellation reason: ${reason.trim()}`;

    this._status = "cancelled";
    this.touch();
  }

  reopen(reason: string): void {
    if (
      this._status !== "completed" &&
      this._status !== "cancelled"
    ) {
      throw new Error(
        "Only completed or cancelled resolutions can be reopened."
      );
    }

    if (!reason.trim()) {
      throw new Error("A reopening reason is required.");
    }

    this._status = "reopened";
    this._completionSummary = undefined;
    this._completedAt = undefined;

    this._actions.push({
      id: `reopen-${Date.now()}`,
      description: `Reopened: ${reason.trim()}`,
      completed: false
    });

    this.touch();
  }

  isOverdue(referenceDate = new Date()): boolean {
    if (
      !this._targetDate ||
      this._status === "completed" ||
      this._status === "cancelled"
    ) {
      return false;
    }

    return referenceDate > this._targetDate;
  }

  toJSON(): ResolutionProps {
    return {
      id: this._id,
      residentId: this._residentId,
      caseId: this._caseId,
      complaintId: this._complaintId,
      appealId: this._appealId,
      title: this._title,
      description: this._description,
      resolutionType: this._resolutionType,
      status: this._status,
      proposedBy: this._proposedBy,
      assignedTo: this._assignedTo,
      targetDate: this.targetDate,
      actions: this.actions,
      approval: this.approval,
      completionSummary: this._completionSummary,
      completedAt: this.completedAt,
      createdAt: this.createdAt,
      updatedAt: this.updatedAt
    };
  }
}
