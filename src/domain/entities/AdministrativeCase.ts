
/**
 * BEAST Resident Rights and Resolution Engine
 * Administrative Case Domain Entity
 */

import {
  CASE_STATUS,
  PRIORITY_LEVEL
} from "../../config/constants.js";

export type AdministrativeCaseStatus =
  (typeof CASE_STATUS)[keyof typeof CASE_STATUS];

export type AdministrativeCasePriority =
  (typeof PRIORITY_LEVEL)[keyof typeof PRIORITY_LEVEL];

export type AdministrativeCaseCategory =
  | "benefits"
  | "housing"
  | "healthcare"
  | "utilities"
  | "family_stability"
  | "administrative"
  | "other";

export interface AdministrativeCaseProps {
  id: string;
  residentId: string;
  title: string;
  description: string;
  category: AdministrativeCaseCategory;
  status: AdministrativeCaseStatus;
  priority: AdministrativeCasePriority;
  assignedTo?: string;
  relatedDecisionReference?: string;
  supportingDocumentIds: string[];
  openedAt: Date;
  dueDate?: Date;
  resolvedAt?: Date;
  createdAt: Date;
  updatedAt: Date;
}

export class AdministrativeCase {
  public readonly id: string;
  public readonly residentId: string;

  private title: string;
  private description: string;
  private category: AdministrativeCaseCategory;
  private status: AdministrativeCaseStatus;
  private priority: AdministrativeCasePriority;
  private assignedTo?: string;
  private relatedDecisionReference?: string;
  private supportingDocumentIds: string[];

  public readonly openedAt: Date;
  private dueDate?: Date;
  private resolvedAt?: Date;

  public readonly createdAt: Date;
  private updatedAt: Date;

  constructor(props: AdministrativeCaseProps) {
    if (!props.id.trim() || !props.residentId.trim()) {
      throw new Error("Case and resident identifiers are required.");
    }

    if (!props.title.trim() || !props.description.trim()) {
      throw new Error("Case title and description are required.");
    }

    this.id = props.id;
    this.residentId = props.residentId;
    this.title = props.title.trim();
    this.description = props.description.trim();
    this.category = props.category;
    this.status = props.status;
    this.priority = props.priority;
    this.assignedTo = props.assignedTo;
    this.relatedDecisionReference = props.relatedDecisionReference;
    this.supportingDocumentIds = [...props.supportingDocumentIds];

    this.openedAt = new Date(props.openedAt);

    if (props.dueDate) {
      this.dueDate = new Date(props.dueDate);
    }

    if (props.resolvedAt) {
      this.resolvedAt = new Date(props.resolvedAt);
    }

    this.createdAt = new Date(props.createdAt);
    this.updatedAt = new Date(props.updatedAt);
  }

  public getStatus(): AdministrativeCaseStatus {
    return this.status;
  }

  public getPriority(): AdministrativeCasePriority {
    return this.priority;
  }

  public getAssignedCoordinator(): string | undefined {
    return this.assignedTo;
  }

  public getDueDate(): Date | undefined {
    return this.dueDate ? new Date(this.dueDate) : undefined;
  }

  public getSupportingDocuments(): readonly string[] {
    return [...this.supportingDocumentIds];
  }

  public assign(coordinatorId: string): void {
    if (!coordinatorId.trim()) {
      throw new Error("A valid coordinator identifier is required.");
    }

    if (this.isTerminal()) {
      throw new Error("Closed or resolved cases cannot be reassigned.");
    }

    this.assignedTo = coordinatorId;
    this.markUpdated();
  }

  public updateDescription(description: string): void {
    if (this.isTerminal()) {
      throw new Error("Closed or resolved cases cannot be modified.");
    }

    if (!description.trim()) {
      throw new Error("Case description cannot be empty.");
    }

    this.description = description.trim();
    this.markUpdated();
  }

  public updatePriority(priority: AdministrativeCasePriority): void {
    if (this.isTerminal()) {
      throw new Error("Closed or resolved cases cannot be reprioritized.");
    }

    this.priority = priority;
    this.markUpdated();
  }

  public updateStatus(status: AdministrativeCaseStatus): void {
    if (this.isTerminal()) {
      throw new Error("Terminal cases cannot change status.");
    }

    if (
      status === CASE_STATUS.RESOLVED ||
      status === CASE_STATUS.CLOSED
    ) {
      throw new Error(
        "Use the dedicated resolution or closure method."
      );
    }

    this.status = status;
    this.markUpdated();
  }

  public setDueDate(date: Date): void {
    if (this.isTerminal()) {
      throw new Error("Terminal cases cannot receive new deadlines.");
    }

    if (Number.isNaN(date.getTime())) {
      throw new Error("A valid due date is required.");
    }

    this.dueDate = new Date(date);
    this.markUpdated();
  }

  public addSupportingDocument(documentId: string): void {
    if (!documentId.trim()) {
      throw new Error("A document identifier is required.");
    }

    if (this.isTerminal()) {
      throw new Error("Terminal cases cannot accept new documents.");
    }

    if (!this.supportingDocumentIds.includes(documentId)) {
      this.supportingDocumentIds.push(documentId);
      this.markUpdated();
    }
  }

  public resolve(): void {
    if (this.isTerminal()) {
      throw new Error("Case is already closed or resolved.");
    }

    this.status = CASE_STATUS.RESOLVED;
    this.resolvedAt = new Date();
    this.markUpdated();
  }

  public close(): void {
    if (this.status !== CASE_STATUS.RESOLVED) {
      throw new Error(
        "A case must be resolved before it can be closed."
      );
    }

    this.status = CASE_STATUS.CLOSED;
    this.markUpdated();
  }

  public isOverdue(referenceDate = new Date()): boolean {
    if (!this.dueDate || this.isTerminal()) {
      return false;
    }

    return this.dueDate.getTime() < referenceDate.getTime();
  }

  public isTerminal(): boolean {
    return (
      this.status === CASE_STATUS.RESOLVED ||
      this.status === CASE_STATUS.CLOSED ||
      this.status === CASE_STATUS.WITHDRAWN
    );
  }

  public toJSON(): AdministrativeCaseProps {
    return {
      id: this.id,
      residentId: this.residentId,
      title: this.title,
      description: this.description,
      category: this.category,
      status: this.status,
      priority: this.priority,
      ...(this.assignedTo ? { assignedTo: this.assignedTo } : {}),
      ...(this.relatedDecisionReference
        ? { relatedDecisionReference: this.relatedDecisionReference }
        : {}),
      supportingDocumentIds: [...this.supportingDocumentIds],
      openedAt: new Date(this.openedAt),
      ...(this.dueDate ? { dueDate: new Date(this.dueDate) } : {}),
      ...(this.resolvedAt
        ? { resolvedAt: new Date(this.resolvedAt) }
        : {}),
      createdAt: new Date(this.createdAt),
      updatedAt: new Date(this.updatedAt)
    };
  }

  private markUpdated(): void {
    this.updatedAt = new Date();
  }
}
