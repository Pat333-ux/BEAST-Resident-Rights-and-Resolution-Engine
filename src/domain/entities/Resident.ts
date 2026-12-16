
/**
 * BEAST Resident Rights and Resolution Engine
 * Resident Domain Entity
 */

import { RESIDENT_STATUS } from "../../config/constants.js";

export interface ResidentContactInformation {
  email?: string;
  phone?: string;
  preferredContactMethod: "email" | "phone" | "sms" | "mail";
}

export interface ResidentAccessibility {
  requiresAssistance: boolean;
  accommodations: string[];
  preferredLanguage: string;
  interpreterRequired: boolean;
}

export interface ResidentPreferences {
  notificationEnabled: boolean;
  emailNotifications: boolean;
  smsNotifications: boolean;
  accessibleCommunication: boolean;
}

export interface ResidentProps {
  id: string;
  externalReference?: string;
  firstName: string;
  lastName: string;
  contact: ResidentContactInformation;
  accessibility: ResidentAccessibility;
  preferences: ResidentPreferences;
  status: ResidentStatus;
  createdAt: Date;
  updatedAt: Date;
}

export type ResidentStatus =
  (typeof RESIDENT_STATUS)[keyof typeof RESIDENT_STATUS];

export class Resident {
  public readonly id: string;
  public readonly externalReference?: string;

  private firstName: string;
  private lastName: string;
  private contact: ResidentContactInformation;
  private accessibility: ResidentAccessibility;
  private preferences: ResidentPreferences;
  private status: ResidentStatus;

  public readonly createdAt: Date;
  private updatedAt: Date;

  constructor(props: ResidentProps) {
    if (!props.id.trim()) {
      throw new Error("Resident identifier is required.");
    }

    if (!props.firstName.trim() || !props.lastName.trim()) {
      throw new Error("Resident name is required.");
    }

    this.id = props.id;
    this.externalReference = props.externalReference;

    this.firstName = props.firstName.trim();
    this.lastName = props.lastName.trim();

    this.contact = { ...props.contact };

    this.accessibility = {
      ...props.accessibility,
      accommodations: [...props.accessibility.accommodations]
    };

    this.preferences = { ...props.preferences };

    this.status = props.status;

    this.createdAt = new Date(props.createdAt);
    this.updatedAt = new Date(props.updatedAt);
  }

  public getFullName(): string {
    return `${this.firstName} ${this.lastName}`;
  }

  public getContactInformation(): ResidentContactInformation {
    return { ...this.contact };
  }

  public getAccessibilityInformation(): ResidentAccessibility {
    return {
      ...this.accessibility,
      accommodations: [...this.accessibility.accommodations]
    };
  }

  public getPreferences(): ResidentPreferences {
    return { ...this.preferences };
  }

  public getStatus(): ResidentStatus {
    return this.status;
  }

  public getUpdatedAt(): Date {
    return new Date(this.updatedAt);
  }

  public updateContactInformation(
    contact: ResidentContactInformation
  ): void {
    this.contact = { ...contact };
    this.markUpdated();
  }

  public updateAccessibility(
    accessibility: ResidentAccessibility
  ): void {
    this.accessibility = {
      ...accessibility,
      accommodations: [...accessibility.accommodations]
    };

    this.markUpdated();
  }

  public updatePreferences(
    preferences: ResidentPreferences
  ): void {
    this.preferences = { ...preferences };
    this.markUpdated();
  }

  public deactivate(): void {
    if (this.status === RESIDENT_STATUS.ARCHIVED) {
      throw new Error("Archived residents cannot be deactivated.");
    }

    this.status = RESIDENT_STATUS.INACTIVE;
    this.markUpdated();
  }

  public reactivate(): void {
    if (this.status === RESIDENT_STATUS.ARCHIVED) {
      throw new Error("Archived residents cannot be reactivated.");
    }

    this.status = RESIDENT_STATUS.ACTIVE;
    this.markUpdated();
  }

  public archive(): void {
    this.status = RESIDENT_STATUS.ARCHIVED;
    this.markUpdated();
  }

  public toJSON(): ResidentProps {
    return {
      id: this.id,
      ...(this.externalReference
        ? { externalReference: this.externalReference }
        : {}),
      firstName: this.firstName,
      lastName: this.lastName,
      contact: { ...this.contact },
      accessibility: {
        ...this.accessibility,
        accommodations: [...this.accessibility.accommodations]
      },
      preferences: { ...this.preferences },
      status: this.status,
      createdAt: new Date(this.createdAt),
      updatedAt: new Date(this.updatedAt)
    };
  }

  private markUpdated(): void {
    this.updatedAt = new Date();
  }
}
