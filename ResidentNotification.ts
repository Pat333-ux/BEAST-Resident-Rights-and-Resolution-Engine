
export type NotificationType =
  | "case_update"
  | "document_request"
  | "document_received"
  | "appeal_deadline"
  | "hearing_reminder"
  | "complaint_update"
  | "resolution_update"
  | "consent_update"
  | "service_referral"
  | "system_alert"
  | "general";

export type NotificationChannel =
  | "in_app"
  | "email"
  | "sms"
  | "mail";

export type NotificationStatus =
  | "pending"
  | "queued"
  | "sent"
  | "delivered"
  | "read"
  | "failed"
  | "cancelled";

export type NotificationPriority =
  | "low"
  | "normal"
  | "high"
  | "urgent";

export interface NotificationDeliveryAttempt {
  channel: NotificationChannel;
  attemptedAt: Date;
  successful: boolean;
  providerReference?: string;
  failureReason?: string;
}

export interface ResidentNotificationProps {
  id: string;
  residentId: string;
  type: NotificationType;
  title: string;
  message: string;
  channel: NotificationChannel;
  priority?: NotificationPriority;
  status?: NotificationStatus;
  relatedCaseId?: string;
  relatedAppealId?: string;
  relatedComplaintId?: string;
  relatedResolutionId?: string;
  actionUrl?: string;
  scheduledAt?: Date;
  sentAt?: Date;
  deliveredAt?: Date;
  readAt?: Date;
  deliveryAttempts?: NotificationDeliveryAttempt[];
  expiresAt?: Date;
  createdAt?: Date;
  updatedAt?: Date;
}

export class ResidentNotification {
  private readonly _id: string;
  private readonly _residentId: string;
  private readonly _type: NotificationType;
  private _title: string;
  private _message: string;
  private readonly _channel: NotificationChannel;
  private _priority: NotificationPriority;
  private _status: NotificationStatus;
  private readonly _relatedCaseId?: string;
  private readonly _relatedAppealId?: string;
  private readonly _relatedComplaintId?: string;
  private readonly _relatedResolutionId?: string;
  private readonly _actionUrl?: string;
  private _scheduledAt?: Date;
  private _sentAt?: Date;
  private _deliveredAt?: Date;
  private _readAt?: Date;
  private _deliveryAttempts: NotificationDeliveryAttempt[];
  private _expiresAt?: Date;
  private readonly _createdAt: Date;
  private _updatedAt: Date;

  constructor(props: ResidentNotificationProps) {
    this._id = props.id;
    this._residentId = props.residentId;
    this._type = props.type;
    this._title = props.title.trim();
    this._message = props.message.trim();
    this._channel = props.channel;
    this._priority = props.priority ?? "normal";
    this._status = props.status ?? "pending";
    this._relatedCaseId = props.relatedCaseId;
    this._relatedAppealId = props.relatedAppealId;
    this._relatedComplaintId = props.relatedComplaintId;
    this._relatedResolutionId = props.relatedResolutionId;
    this._actionUrl = props.actionUrl;
    this._scheduledAt = props.scheduledAt
      ? this.cloneDate(props.scheduledAt)
      : undefined;
    this._sentAt = props.sentAt
      ? this.cloneDate(props.sentAt)
      : undefined;
    this._deliveredAt = props.deliveredAt
      ? this.cloneDate(props.deliveredAt)
      : undefined;
    this._readAt = props.readAt
      ? this.cloneDate(props.readAt)
      : undefined;
    this._deliveryAttempts = (
      props.deliveryAttempts ?? []
    ).map((attempt) => ({
      ...attempt,
      attemptedAt: this.cloneDate(attempt.attemptedAt)
    }));
    this._expiresAt = props.expiresAt
      ? this.cloneDate(props.expiresAt)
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
      throw new Error("Invalid notification date.");
    }

    return date;
  }

  private validate(): void {
    if (!this._id || !this._residentId) {
      throw new Error(
        "Notification ID and resident ID are required."
      );
    }

    if (!this._title || !this._message) {
      throw new Error(
        "Notification title and message are required."
      );
    }

    if (
      this._status === "read" &&
      !this._readAt
    ) {
      throw new Error(
        "Read notifications require a read timestamp."
      );
    }

    if (
      this._status === "delivered" &&
      !this._deliveredAt
    ) {
      throw new Error(
        "Delivered notifications require a delivery timestamp."
      );
    }

    if (
      this._expiresAt &&
      this._scheduledAt &&
      this._expiresAt <= this._scheduledAt
    ) {
      throw new Error(
        "Expiration must occur after scheduled delivery."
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

  get type(): NotificationType {
    return this._type;
  }

  get title(): string {
    return this._title;
  }

  get message(): string {
    return this._message;
  }

  get channel(): NotificationChannel {
    return this._channel;
  }

  get priority(): NotificationPriority {
    return this._priority;
  }

  get status(): NotificationStatus {
    return this._status;
  }

  get scheduledAt(): Date | undefined {
    return this._scheduledAt
      ? new Date(this._scheduledAt)
      : undefined;
  }

  get sentAt(): Date | undefined {
    return this._sentAt
      ? new Date(this._sentAt)
      : undefined;
  }

  get deliveredAt(): Date | undefined {
    return this._deliveredAt
      ? new Date(this._deliveredAt)
      : undefined;
  }

  get readAt(): Date | undefined {
    return this._readAt
      ? new Date(this._readAt)
      : undefined;
  }

  get deliveryAttempts(): NotificationDeliveryAttempt[] {
    return this._deliveryAttempts.map((attempt) => ({
      ...attempt,
      attemptedAt: new Date(attempt.attemptedAt)
    }));
  }

  get createdAt(): Date {
    return new Date(this._createdAt);
  }

  get updatedAt(): Date {
    return new Date(this._updatedAt);
  }

  schedule(scheduledAt: Date): void {
    if (
      this._status === "sent" ||
      this._status === "delivered" ||
      this._status === "read"
    ) {
      throw new Error(
        "Sent notifications cannot be rescheduled."
      );
    }

    const scheduled = this.cloneDate(scheduledAt);

    if (
      this._expiresAt &&
      scheduled >= this._expiresAt
    ) {
      throw new Error(
        "Scheduled delivery must precede expiration."
      );
    }

    this._scheduledAt = scheduled;
    this._status = "pending";
    this.touch();
  }

  updatePriority(priority: NotificationPriority): void {
    if (
      this._status === "delivered" ||
      this._status === "read" ||
      this._status === "cancelled"
    ) {
      throw new Error(
        "This notification can no longer be reprioritized."
      );
    }

    this._priority = priority;
    this.touch();
  }

  recordDeliveryAttempt(
    attempt: NotificationDeliveryAttempt
  ): void {
    if (
      this._status === "cancelled" ||
      this._status === "read"
    ) {
      throw new Error(
        "Cancelled or read notifications cannot be retried."
      );
    }

    this._deliveryAttempts.push({
      ...attempt,
      attemptedAt: this.cloneDate(attempt.attemptedAt)
    });

    if (attempt.successful) {
      this._status = "sent";
      this._sentAt = this.cloneDate(attempt.attemptedAt);
    } else {
      this._status = "failed";
    }

    this.touch();
  }

  markDelivered(deliveredAt = new Date()): void {
    if (this._status !== "sent") {
      throw new Error(
        "Only sent notifications can be marked delivered."
      );
    }

    this._deliveredAt = this.cloneDate(deliveredAt);
    this._status = "delivered";
    this.touch();
  }

  markRead(readAt = new Date()): void {
    if (
      this._status !== "delivered" &&
      this._status !== "sent"
    ) {
      throw new Error(
        "Only sent or delivered notifications can be marked read."
      );
    }

    this._readAt = this.cloneDate(readAt);
    this._status = "read";
    this.touch();
  }

  cancel(): void {
    if (
      this._status === "delivered" ||
      this._status === "read"
    ) {
      throw new Error(
        "Delivered or read notifications cannot be cancelled."
      );
    }

    this._status = "cancelled";
    this.touch();
  }

  isExpired(referenceDate = new Date()): boolean {
    if (!this._expiresAt) {
      return false;
    }

    return referenceDate >= this._expiresAt;
  }

  toJSON(): ResidentNotificationProps {
    return {
      id: this._id,
      residentId: this._residentId,
      type: this._type,
      title: this._title,
      message: this._message,
      channel: this._channel,
      priority: this._priority,
      status: this._status,
      relatedCaseId: this._relatedCaseId,
      relatedAppealId: this._relatedAppealId,
      relatedComplaintId: this._relatedComplaintId,
      relatedResolutionId: this._relatedResolutionId,
      actionUrl: this._actionUrl,
      scheduledAt: this.scheduledAt,
      sentAt: this.sentAt,
      deliveredAt: this.deliveredAt,
      readAt: this.readAt,
      deliveryAttempts: this.deliveryAttempts,
      expiresAt: this._expiresAt
        ? new Date(this._expiresAt)
        : undefined,
      createdAt: this.createdAt,
      updatedAt: this.updatedAt
    };
  }
}
