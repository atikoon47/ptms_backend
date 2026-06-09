import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import * as nodemailer from 'nodemailer';
import {
  NotificationPayload,
  NotificationProvider,
} from '../interfaces/notification-provider.interface';

@Injectable()
export class SmtpEmailProvider implements NotificationProvider {
  readonly channel = 'email';
  private readonly logger = new Logger(SmtpEmailProvider.name);
  private transporter: nodemailer.Transporter | null = null;

  constructor(private readonly configService: ConfigService) {
    const host = this.configService.get<string>('SMTP_HOST');
    const port = this.configService.get<number>('SMTP_PORT') || 587;
    const user = this.configService.get<string>('SMTP_USER');
    const pass = this.configService.get<string>('SMTP_PASS');

    if (host && user && pass) {
      this.transporter = nodemailer.createTransport({
        host,
        port: Number(port),
        secure: Number(port) === 465, // true for port 465, false for other ports like 587
        auth: {
          user,
          pass,
        },
      });
    } else {
      this.logger.warn(
        'SMTP configurations (SMTP_HOST, SMTP_USER, SMTP_PASS) not fully configured, skipping email notification setup',
      );
    }
  }

  async send(recipientEmail: string, payload: NotificationPayload): Promise<void> {
    if (!this.transporter) {
      this.logger.warn(
        'SMTP transporter not initialized, skipping email notification',
      );
      return;
    }

    const fromEmail =
      this.configService.get<string>('SMTP_FROM_EMAIL') ||
      this.configService.get<string>('SMTP_USER') ||
      'noreply@ptms.app';

    try {
      await this.transporter.sendMail({
        from: fromEmail,
        to: recipientEmail,
        subject: this.buildSubject(payload),
        text: this.buildPlainTextBody(payload),
      });
      this.logger.log(
        `Email notification sent to ${recipientEmail} via SMTP for ${payload.bodyPart} review`,
      );
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Unknown error';
      this.logger.warn(
        `Failed to send email to ${recipientEmail} via SMTP: ${message}`,
      );
      // Graceful degradation: notification failure must not affect ptReview flow
    }
  }

  private buildSubject(payload: NotificationPayload): string {
    return `ผลการประเมินกายภาพบำบัด - ${payload.bodyPart} | PTMS`;
  }

  private buildPlainTextBody(payload: NotificationPayload): string {
    const aiScoreText =
      payload.aiScore !== null && payload.aiScore !== undefined
        ? `${payload.aiScore}`
        : 'N/A';
    const qomScoreText =
      payload.qomScore !== null && payload.qomScore !== undefined
        ? `${payload.qomScore}`
        : 'N/A';

    const ptDisplayName = payload.ptName
      ? payload.ptName.startsWith('กภ.') || payload.ptName.startsWith('PT')
        ? payload.ptName
        : `กภ. ${payload.ptName}`
      : 'นักกายภาพบำบัด';

    const lines = [
      '===================================',
      '  รายงานผลประเมินกายภาพบำบัด',
      '  Physical Therapy Assessment Report',
      '===================================',
      '',
      `คนไข้: คุณ ${payload.patientName}`,
      `ผู้ประเมิน: ${ptDisplayName}`,
      `ส่วนที่ทำกายภาพ: ${payload.bodyPart}`,
      '',
      '--- คะแนนการประเมิน ---',
      `คะแนน AI:             ${aiScoreText}`,
      `คะแนน QOM:            ${qomScoreText}`,
      `คะแนนจากนักกายภาพ:    ${payload.ptScore} / 10`,
      '',
      '--- ความเห็นจากนักกายภาพบำบัด ---',
      payload.ptReview || 'ไม่มีความเห็นเพิ่มเติม',
      '',
    ];

    if (payload.portalUrl) {
      lines.push(`ดูรายละเอียดเพิ่มเติมได้ที่: ${payload.portalUrl}`);
      lines.push('');
    }

    lines.push('---');
    lines.push('PTMS - Physical Therapy Management System');

    return lines.join('\n');
  }
}
