/**
 * Notification payload sent to all notification providers.
 * Contains the review summary data needed to compose a notification message.
 */
export interface NotificationPayload {
  patientName: string;
  planName: string;
  bodyPart: string;
  aiScore: number | null;
  qomScore: number | null;
  ptScore: number;
  ptReview: string;
  portalUrl?: string;
  ptName?: string;
}

/**
 * Interface that all notification providers must implement.
 * Each provider handles delivery through a specific channel (LINE, Email, etc.).
 */
export interface NotificationProvider {
  /** Unique channel identifier (e.g., 'line', 'email') */
  readonly channel: string;

  /**
   * Send a notification to a recipient.
   * Implementations must NOT throw — failures should be logged and swallowed
   * to prevent notification errors from affecting the primary business flow.
   */
  send(recipientId: string, payload: NotificationPayload): Promise<void>;
}
