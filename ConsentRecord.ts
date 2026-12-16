
export type ConsentCategory =
  | "data_collection"
  | "data_processing"
  | "agency_information_sharing"
  | "community_provider_referral"
  | "document_access"
  | "authorized_advocate"
  | "health_related"
  | "electronic_communication"
  | "other";

export type ConsentStatus =
  | "pending"
  | "active"
  | "expired"
  | "withdrawn"
  | "denied"
  | "superseded";

export type ConsentMethod =
  | "electronic_signature"
  | "written_signature"
  | "recorded_verbal"
  | "in_person"
  | "other";

export interface ConsentScope {
  dataCategories: string[];
  authorizedOrganizations: string[];
  authorizedIndividuals: string[];
  permittedPurposes: string[];
  restrictions: string[];
}

export interface ConsentEvidence {
  method: ConsentMethod;
  recordedBy: string;
  recordedAt: Date;
  evidenceReference?: string;
  policyVersion?: string;
}

export interface ConsentWithdrawal {
  withdrawnBy: string;
  withdrawnAt: Date;
  reason?: string;
  confirmationReference?: string;
}

export interface ConsentRecordProps {
  id: string;
  residentId: string;
  category: ConsentCategory;
  title: string;
  description: string;
  purpose: string;
  scope: ConsentScope;
  status?: ConsentStatus;
  evidence?: ConsentEvidence;
  effectiveAt?: Date;
  expiresAt?: Date;
  withdrawal?: ConsentWithdrawal;
  supersededBy?: string;
  createdAt?: Date;
  updatedAt?: Date;
}

export class ConsentRecord {
  private readonly _id: string;
  private readonly _residentId: string;
  private readonly _category: ConsentCategory;
  private _title: string;
  private _description: string;
  private _purpose: string;
  private _scope: ConsentScope;
  private _status: ConsentStatus;
  private _evidence?: ConsentEvidence;
  private _effectiveAt?: Date;
  private _expiresAt?: Date;
  private _withdrawal?: ConsentWithdrawal;
  private _supersededBy?: string;
  private readonly _createdAt: Date;
  private _updatedAt: Date;

  constructor(props: ConsentRecordProps) {
    this._id = props.id;
    this._residentId = props.residentId;
    this._category = props.category;
    this._title = props.title.trim();
    this._description = props.description.trim();
    this._purpose = props.purpose.trim();

    this._scope = this.cloneScope(props.scope);
    this._status = props.status ?? "pending";

    this._evidence = props.evidence
      ? {
          ...props.evidence,
          recordedAt: this.cloneDate(props.evidence.recordedAt)
        }
      : undefined;

    this._effectiveAt = props.effectiveAt
      ? this.cloneDate(props.effectiveAt)
      : undefined;

    this._expiresAt = props.expiresAt
      ? this.cloneDate(props.expiresAt)
      : undefined;

    this._withdrawal = props.withdrawal
      ? {
          ...props.withdrawal,
          withdrawnAt: this.cloneDate(
            props.withdrawal.withdrawnAt
          )
        }
      : undefined;

    this._supersededBy = props.supersededBy;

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
      throw new Error("Invalid consent date.");
    }

    return date;
  }

  private cloneScope(scope: ConsentScope): ConsentScope {
    return {
      dataCategories: [...scope.dataCategories],
      authorizedOrganizations: [
        ...scope.authorizedOrganizations
      ],
      authorizedIndividuals: [
        ...scope.authorizedIndividuals
      ],
      permittedPurposes: [...scope.permittedPurposes],
      restrictions: [...scope.restrictions]
    };
  }

  private validate(): void {
    if (!this._id || !this._residentId) {
      throw new Error(
        "Consent ID and resident ID are required."
      );
    }

    if (
      !this._title ||
      !this._description ||
      !this._purpose
    ) {
      throw new Error(
        "Consent title, description, and purpose are required."
      );
    }

    if (
      this._expiresAt &&
      this._effectiveAt &&
      this._expiresAt <= this._effectiveAt
    ) {
      throw new Error(
        "Consent expiration must occur after its effective date."
      );
    }

    if (
      this._status === "active" &&
      (!this._evidence || !this._effectiveAt)
    ) {
      throw new Error(
        "Active consent requires evidence and an effective date."
      );
    }

    if (
      this._status === "withdrawn" &&
      !this._withdrawal
    ) {
      throw new Error(
        "Withdrawn consent requires a withdrawal record."
      );
    }

    if (
      this._status === "superseded" &&
      !this._supersededBy
    ) {
      throw new Error(
        "Superseded consent must reference its replacement."
      );
    }
  }

  private touch(): void {
    this._updatedAt = new Date();
  }

  private ensurePending(): void {
    if (this._status !== "pending") {
      throw new Error(
        "Only pending consent records can be edited."
      );
    }
  }

  get id(): string {
    return this._id;
  }

  get residentId(): string {
    return this._residentId;
  }

  get category(): ConsentCategory {
    return this._category;
  }

  get title(): string {
    return this._title;
  }

  get description(): string {
    return this._description;
  }

  get purpose(): string {
    return this._purpose;
  }

  get scope(): ConsentScope {
    return this.cloneScope(this._scope);
  }

  get status(): ConsentStatus {
    return this._status;
  }

  get evidence(): ConsentEvidence | undefined {
    return this._evidence
      ? {
          ...this._evidence,
          recordedAt: new Date(this._evidence.recordedAt)
        }
      : undefined;
  }

  get effectiveAt(): Date | undefined {
    return this._effectiveAt
      ? new Date(this._effectiveAt)
      : undefined;
  }

  get expiresAt(): Date | undefined {
    return this._expiresAt
      ? new Date(this._expiresAt)
      : undefined;
  }

  get withdrawal(): ConsentWithdrawal | undefined {
    return this._withdrawal
      ? {
          ...this._withdrawal,
          withdrawnAt: new Date(this._withdrawal.withdrawnAt)
        }
      : undefined;
  }

  get createdAt(): Date {
    return new Date(this._createdAt);
  }

  get updatedAt(): Date {
    return new Date(this._updatedAt);
  }

  updateScope(scope: ConsentScope): void {
    this.ensurePending();

    this._scope = this.cloneScope(scope);
    this.touch();
  }

  updatePurpose(purpose: string): void {
    this.ensurePending();

    if (!purpose.trim()) {
      throw new Error("Consent purpose cannot be empty.");
    }

    this._purpose = purpose.trim();
    this.touch();
  }

  activate(
    evidence: ConsentEvidence,
    effectiveAt: Date,
    expiresAt?: Date
  ): void {
    this.ensurePending();

    if (!evidence.recordedBy.trim()) {
      throw new Error("Consent recorder ID is required.");
    }

    if (
      !evidence.method ||
      !["electronic_signature", "written_signature",
        "recorded_verbal", "in_person", "other"].includes(
          evidence.method
        )
    ) {
      throw new Error("A valid consent method is required.");
    }

    const effective = this.cloneDate(effectiveAt);
    const expiration = expiresAt
      ? this.cloneDate(expiresAt)
      : undefined;

    if (expiration && expiration <= effective) {
      throw new Error(
        "Expiration must occur after the effective date."
      );
    }

    this._evidence = {
      ...evidence,
      recordedAt: this.cloneDate(evidence.recordedAt)
    };

    this._effectiveAt = effective;
    this._expiresAt = expiration;
    this._status = "active";

    this.touch();
  }

  deny(reason?: string): void {
    this.ensurePending();

    this._status = "denied";

    if (reason?.trim()) {
      this._description =
        `${this._description}\nConsent denied: ${reason.trim()}`;
    }

    this.touch();
  }

  withdraw(
    withdrawnBy: string,
    reason?: string,
    confirmationReference?: string
  ): void {
    if (this._status !== "active") {
      throw new Error(
        "Only active consent can be withdrawn."
      );
    }

    if (!withdrawnBy.trim()) {
      throw new Error(
        "Withdrawal actor ID is required."
      );
    }

    this._withdrawal = {
      withdrawnBy,
      withdrawnAt: new Date(),
      reason,
      confirmationReference
    };

    this._status = "withdrawn";
    this.touch();
  }

  expire(referenceDate = new Date()): boolean {
    if (
      this._status !== "active" ||
      !this._expiresAt
    ) {
      return false;
    }

    if (referenceDate < this._expiresAt) {
      return false;
    }

    this._status = "expired";
    this.touch();

    return true;
  }

  supersede(replacementConsentId: string): void {
    if (this._status !== "active") {
      throw new Error(
        "Only active consent can be superseded."
      );
    }

    if (!replacementConsentId.trim()) {
      throw new Error(
        "Replacement consent ID is required."
      );
    }

    if (replacementConsentId === this._id) {
      throw new Error(
        "A consent record cannot supersede itself."
      );
    }

    this._supersededBy = replacementConsentId;
    this._status = "superseded";
    this.touch();
  }

  isEffective(referenceDate = new Date()): boolean {
    if (
      this._status !== "active" ||
      !this._effectiveAt
    ) {
      return false;
    }

    if (referenceDate < this._effectiveAt) {
      return false;
    }

    if (
      this._expiresAt &&
      referenceDate >= this._expiresAt
    ) {
      return false;
    }

    return true;
  }

  authorizes(
    purpose: string,
    organization?: string,
    individual?: string
  ): boolean {
    if (!this.isEffective()) {
      return false;
    }

    const purposeAllowed =
      this._scope.permittedPurposes.includes(purpose);

    const organizationAllowed =
      !organization ||
      this._scope.authorizedOrganizations.includes(
        organization
      );

    const individualAllowed =
      !individual ||
      this._scope.authorizedIndividuals.includes(
        individual
      );

    return (
      purposeAllowed &&
      organizationAllowed &&
      individualAllowed
    );
  }

  toJSON(): ConsentRecordProps {
    return {
      id: this._id,
      residentId: this._residentId,
      category: this._category,
      title: this._title,
      description: this._description,
      purpose: this._purpose,
      scope: this.scope,
      status: this._status,
      evidence: this.evidence,
      effectiveAt: this.effectiveAt,
      expiresAt: this.expiresAt,
      withdrawal: this.withdrawal,
      supersededBy: this._supersededBy,
      createdAt: this.createdAt,
      updatedAt: this.updatedAt
    };
  }
}
