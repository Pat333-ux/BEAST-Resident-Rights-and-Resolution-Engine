
export type DocumentCategory =
  | "identity"
  | "income"
  | "residency"
  | "medical"
  | "household"
  | "agency_notice"
  | "appeal_evidence"
  | "complaint_evidence"
  | "correspondence"
  | "consent"
  | "other";

export type DocumentStatus =
  | "uploaded"
  | "pending_review"
  | "verified"
  | "rejected"
  | "archived"
  | "deleted";

export type DocumentClassification =
  | "public"
  | "internal"
  | "confidential"
  | "restricted";

export interface DocumentReview {
  reviewerId: string;
  status: "verified" | "rejected";
  reviewedAt: Date;
  reason?: string;
}

export interface DocumentProps {
  id: string;
  residentId: string;
  caseId?: string;
  appealId?: string;
  complaintId?: string;
  fileName: string;
  originalFileName: string;
  mimeType: string;
  fileSize: number;
  storageKey: string;
  checksum: string;
  category: DocumentCategory;
  classification: DocumentClassification;
  status?: DocumentStatus;
  description?: string;
  uploadedBy: string;
  uploadedAt?: Date;
  expirationDate?: Date;
  review?: DocumentReview;
  version?: number;
  createdAt?: Date;
  updatedAt?: Date;
}

export class Document {
  private readonly _id: string;
  private readonly _residentId: string;
  private readonly _caseId?: string;
  private readonly _appealId?: string;
  private readonly _complaintId?: string;
  private _fileName: string;
  private _originalFileName: string;
  private _mimeType: string;
  private _fileSize: number;
  private _storageKey: string;
  private _checksum: string;
  private _category: DocumentCategory;
  private _classification: DocumentClassification;
  private _status: DocumentStatus;
  private _description?: string;
  private readonly _uploadedBy: string;
  private readonly _uploadedAt: Date;
  private _expirationDate?: Date;
  private _review?: DocumentReview;
  private _version: number;
  private readonly _createdAt: Date;
  private _updatedAt: Date;

  constructor(props: DocumentProps) {
    this._id = props.id;
    this._residentId = props.residentId;
    this._caseId = props.caseId;
    this._appealId = props.appealId;
    this._complaintId = props.complaintId;
    this._fileName = props.fileName;
    this._originalFileName = props.originalFileName;
    this._mimeType = props.mimeType.toLowerCase();
    this._fileSize = props.fileSize;
    this._storageKey = props.storageKey;
    this._checksum = props.checksum;
    this._category = props.category;
    this._classification = props.classification;
    this._status = props.status ?? "uploaded";
    this._description = props.description;
    this._uploadedBy = props.uploadedBy;
    this._uploadedAt = props.uploadedAt
      ? this.cloneDate(props.uploadedAt)
      : new Date();
    this._expirationDate = props.expirationDate
      ? this.cloneDate(props.expirationDate)
      : undefined;
    this._review = props.review
      ? {
          ...props.review,
          reviewedAt: this.cloneDate(props.review.reviewedAt)
        }
      : undefined;
    this._version = props.version ?? 1;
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
      throw new Error("Invalid document date.");
    }

    return date;
  }

  private validate(): void {
    if (
      !this._id ||
      !this._residentId ||
      !this._uploadedBy ||
      !this._fileName ||
      !this._originalFileName ||
      !this._storageKey ||
      !this._checksum
    ) {
      throw new Error(
        "Document identity, ownership, file, storage, and checksum fields are required."
      );
    }

    if (
      !Number.isFinite(this._fileSize) ||
      this._fileSize <= 0 ||
      this._fileSize > 20 * 1024 * 1024
    ) {
      throw new Error(
        "Document file size must be between 1 byte and 20 MB."
      );
    }

    if (!this._mimeType.includes("/")) {
      throw new Error("A valid MIME type is required.");
    }

    if (
      !Number.isInteger(this._version) ||
      this._version < 1
    ) {
      throw new Error(
        "Document version must be a positive integer."
      );
    }

    if (
      this._status === "verified" &&
      !this._review
    ) {
      throw new Error(
        "A verified document must have a review record."
      );
    }

    if (
      this._status === "rejected" &&
      !this._review
    ) {
      throw new Error(
        "A rejected document must have a review record."
      );
    }
  }

  private ensureNotArchivedOrDeleted(): void {
    if (
      this._status === "archived" ||
      this._status === "deleted"
    ) {
      throw new Error(
        "Archived or deleted documents cannot be modified."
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

  get appealId(): string | undefined {
    return this._appealId;
  }

  get complaintId(): string | undefined {
    return this._complaintId;
  }

  get fileName(): string {
    return this._fileName;
  }

  get originalFileName(): string {
    return this._originalFileName;
  }

  get mimeType(): string {
    return this._mimeType;
  }

  get fileSize(): number {
    return this._fileSize;
  }

  get storageKey(): string {
    return this._storageKey;
  }

  get checksum(): string {
    return this._checksum;
  }

  get category(): DocumentCategory {
    return this._category;
  }

  get classification(): DocumentClassification {
    return this._classification;
  }

  get status(): DocumentStatus {
    return this._status;
  }

  get uploadedBy(): string {
    return this._uploadedBy;
  }

  get uploadedAt(): Date {
    return new Date(this._uploadedAt);
  }

  get review(): DocumentReview | undefined {
    return this._review
      ? {
          ...this._review,
          reviewedAt: new Date(this._review.reviewedAt)
        }
      : undefined;
  }

  get version(): number {
    return this._version;
  }

  get createdAt(): Date {
    return new Date(this._createdAt);
  }

  get updatedAt(): Date {
    return new Date(this._updatedAt);
  }

  updateDescription(description: string): void {
    this.ensureNotArchivedOrDeleted();

    this._description = description.trim();
    this.touch();
  }

  updateCategory(category: DocumentCategory): void {
    this.ensureNotArchivedOrDeleted();

    this._category = category;
    this.touch();
  }

  updateClassification(
    classification: DocumentClassification
  ): void {
    this.ensureNotArchivedOrDeleted();

    this._classification = classification;
    this.touch();
  }

  submitForReview(): void {
    this.ensureNotArchivedOrDeleted();

    if (
      this._status !== "uploaded" &&
      this._status !== "rejected"
    ) {
      throw new Error(
        "Only uploaded or rejected documents can be submitted for review."
      );
    }

    this._status = "pending_review";
    this._review = undefined;
    this.touch();
  }

  recordReview(review: DocumentReview): void {
    this.ensureNotArchivedOrDeleted();

    if (this._status !== "pending_review") {
      throw new Error(
        "Document must be pending review before a review is recorded."
      );
    }

    if (!review.reviewerId.trim()) {
      throw new Error("Reviewer ID is required.");
    }

    if (
      review.status !== "verified" &&
      review.status !== "rejected"
    ) {
      throw new Error("Invalid document review status.");
    }

    this._review = {
      ...review,
      reviewedAt: this.cloneDate(review.reviewedAt)
    };

    this._status = review.status;
    this.touch();
  }

  setExpirationDate(expirationDate: Date): void {
    this.ensureNotArchivedOrDeleted();

    this._expirationDate = this.cloneDate(expirationDate);
    this.touch();
  }

  createNewVersion(
    fileName: string,
    storageKey: string,
    checksum: string,
    fileSize: number
  ): void {
    this.ensureNotArchivedOrDeleted();

    if (!fileName.trim() || !storageKey.trim() || !checksum.trim()) {
      throw new Error(
        "New version requires file name, storage key, and checksum."
      );
    }

    if (
      !Number.isFinite(fileSize) ||
      fileSize <= 0 ||
      fileSize > 20 * 1024 * 1024
    ) {
      throw new Error(
        "New document version must be between 1 byte and 20 MB."
      );
    }

    this._fileName = fileName;
    this._storageKey = storageKey;
    this._checksum = checksum;
    this._fileSize = fileSize;
    this._version += 1;
    this._status = "uploaded";
    this._review = undefined;
    this.touch();
  }

  archive(): void {
    if (this._status === "deleted") {
      throw new Error("Deleted documents cannot be archived.");
    }

    this._status = "archived";
    this.touch();
  }

  markDeleted(): void {
    if (this._status === "deleted") {
      return;
    }

    this._status = "deleted";
    this.touch();
  }

  isExpired(referenceDate = new Date()): boolean {
    if (!this._expirationDate) {
      return false;
    }

    return (
      referenceDate.getTime() >
      this._expirationDate.getTime()
    );
  }

  toJSON(): DocumentProps {
    return {
      id: this._id,
      residentId: this._residentId,
      caseId: this._caseId,
      appealId: this._appealId,
      complaintId: this._complaintId,
      fileName: this._fileName,
      originalFileName: this._originalFileName,
      mimeType: this._mimeType,
      fileSize: this._fileSize,
      storageKey: this._storageKey,
      checksum: this._checksum,
      category: this._category,
      classification: this._classification,
      status: this._status,
      description: this._description,
      uploadedBy: this._uploadedBy,
      uploadedAt: this.uploadedAt,
      expirationDate: this._expirationDate
        ? new Date(this._expirationDate)
        : undefined,
      review: this.review,
      version: this._version,
      createdAt: this.createdAt,
      updatedAt: this.updatedAt
    };
  }
}
