import { Injectable, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { patient } from 'src/patient/entities/patient.entity';
import { NotificationPayload } from './interfaces/notification-provider.interface';
import { LineMessagingProvider } from './providers/line-messaging.provider';
import { SmtpEmailProvider } from './providers/smtp-email.provider';

@Injectable()
export class NotificationService {
  private readonly logger = new Logger(NotificationService.name);

  constructor(
    @InjectRepository(patient)
    private readonly patientRepository: Repository<patient>,
    private readonly lineProvider: LineMessagingProvider,
    private readonly emailProvider: SmtpEmailProvider,
  ) {}

  /**
   * Notify a patient about a PT review result.
   * Resolves the patient profile, then dispatches to available channels.
   * This method is designed to be called asynchronously and must never throw.
   */
  async notifyPatientReview(
    patientId: number,
    payload: NotificationPayload,
  ): Promise<void> {
    try {
      const patientProfile = await this.patientRepository.findOne({
        where: { id: patientId },
        relations: ['user'],
      });

      if (!patientProfile) {
        this.logger.warn(
          `Patient #${patientId} not found, skipping notification`,
        );
        return;
      }

      // Enrich payload with patient name
      const enrichedPayload: NotificationPayload = {
        ...payload,
        patientName: patientProfile.full_name,
      };

      // Channel 1: LINE
      if (patientProfile.line_user_id) {
        await this.lineProvider.send(
          patientProfile.line_user_id,
          enrichedPayload,
        );
      } else {
        this.logger.debug(
          `Patient #${patientId} has no LINE User ID, skipping LINE notification`,
        );
      }

      // Channel 2: Email
      if (patientProfile.user?.email) {
        await this.emailProvider.send(
          patientProfile.user.email,
          enrichedPayload,
        );
      } else {
        this.logger.debug(
          `Patient #${patientId} has no email, skipping email notification`,
        );
      }
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Unknown error';
      this.logger.error(
        `Notification dispatch failed for patient #${patientId}: ${message}`,
      );
      // Swallow error: notification must never break the calling flow
    }
  }
}

