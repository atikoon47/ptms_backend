import { HttpService } from '@nestjs/axios';
import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import {
  NotificationPayload,
  NotificationProvider,
} from '../interfaces/notification-provider.interface';

const LINE_PUSH_API_URL = 'https://api.line.me/v2/bot/message/push';
const LINE_API_TIMEOUT_MS = 10000;

@Injectable()
export class LineMessagingProvider implements NotificationProvider {
  readonly channel = 'line';
  private readonly logger = new Logger(LineMessagingProvider.name);

  constructor(
    private readonly httpService: HttpService,
    private readonly configService: ConfigService,
  ) {}

  async send(lineUserId: string, payload: NotificationPayload): Promise<void> {
    const token = this.configService.get<string>('LINE_CHANNEL_ACCESS_TOKEN');
    if (!token) {
      this.logger.warn(
        'LINE_CHANNEL_ACCESS_TOKEN not configured, skipping LINE notification',
      );
      return;
    }

    try {
      await this.httpService.axiosRef.post(
        LINE_PUSH_API_URL,
        {
          to: lineUserId,
          messages: [this.buildFlexMessage(payload)],
        },
        {
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`,
          },
          timeout: LINE_API_TIMEOUT_MS,
        },
      );
      this.logger.log(
        `LINE notification sent to ${lineUserId} for ${payload.bodyPart} review`,
      );
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Unknown error';
      this.logger.warn(
        `Failed to send LINE message to ${lineUserId}: ${message}`,
      );
      // Graceful degradation: notification failure must not affect ptReview flow
    }
  }

  private buildFlexMessage(payload: NotificationPayload) {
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

    return {
      type: 'flex',
      altText: `ผลการประเมินกายภาพบำบัดของ คุณ ${payload.patientName} (${payload.bodyPart})`,
      contents: {
        type: 'bubble',
        size: 'mega',
        header: {
          type: 'box',
          layout: 'vertical',
          backgroundColor: '#F8FAFC',
          paddingAll: '20px',
          contents: [
            {
              type: 'text',
              text: '🏥 รายงานผลประเมินกายภาพบำบัด',
              weight: 'bold',
              size: 'lg',
              color: '#0F172A',
            },
            {
              type: 'box',
              layout: 'vertical',
              margin: 'md',
              spacing: 'xs',
              contents: [
                {
                  type: 'text',
                  text: `คนไข้: คุณ ${payload.patientName}`,
                  size: 'sm',
                  color: '#475569',
                },
                {
                  type: 'text',
                  text: `ผู้ประเมิน: ${ptDisplayName}`,
                  size: 'sm',
                  color: '#475569',
                },
              ],
            },
          ],
        },
        body: {
          type: 'box',
          layout: 'vertical',
          paddingAll: '20px',
          contents: [
            {
              type: 'box',
              layout: 'horizontal',
              contents: [
                {
                  type: 'text',
                  text: 'ส่วนที่ทำกายภาพ',
                  size: 'sm',
                  color: '#64748B',
                  flex: 0,
                },
                {
                  type: 'text',
                  text: payload.bodyPart,
                  size: 'sm',
                  weight: 'bold',
                  color: '#1E293B',
                  align: 'end',
                },
              ],
            },
            {
              type: 'separator',
              margin: 'lg',
              color: '#E2E8F0',
            },
            {
              type: 'box',
              layout: 'vertical',
              margin: 'lg',
              spacing: 'md',
              backgroundColor: '#F1F5F9',
              paddingAll: '12px',
              cornerRadius: 'md',
              contents: [
                {
                  type: 'text',
                  text: 'คะแนนการประเมิน',
                  size: 'xs',
                  weight: 'bold',
                  color: '#64748B',
                },
                this.buildScoreRow('คะแนน AI', aiScoreText, '#334155'),
                this.buildScoreRow('คะแนน QOM', qomScoreText, '#334155'),
                this.buildScoreRow(
                  'คะแนนจากนักกายภาพ',
                  `${payload.ptScore} / 10`,
                  '#0F766E',
                  true,
                ),
              ],
            },
            {
              type: 'box',
              layout: 'vertical',
              margin: 'lg',
              backgroundColor: '#F0FDF4',
              borderColor: '#DCFCE7',
              borderWidth: '1px',
              cornerRadius: 'md',
              paddingAll: '12px',
              contents: [
                {
                  type: 'text',
                  text: '✍️ ความเห็นจากนักกายภาพบำบัด',
                  weight: 'bold',
                  size: 'sm',
                  color: '#166534',
                },
                {
                  type: 'text',
                  text: payload.ptReview || 'ไม่มีความเห็นเพิ่มเติม',
                  size: 'sm',
                  color: '#1E293B',
                  wrap: true,
                  margin: 'sm',
                },
              ],
            },
          ],
        },
        footer: payload.portalUrl
          ? {
              type: 'box',
              layout: 'vertical',
              contents: [
                {
                  type: 'button',
                  action: {
                    type: 'uri',
                    label: 'ดูรายละเอียดรายงานฉบับเต็ม',
                    uri: payload.portalUrl,
                  },
                  style: 'primary',
                  color: '#0F766E',
                },
              ],
              paddingAll: '20px',
            }
          : undefined,
      },
    };
  }

  private buildScoreRow(
    label: string,
    value: string,
    color = '#111111',
    isBold = true,
  ) {
    return {
      type: 'box',
      layout: 'horizontal',
      contents: [
        {
          type: 'text',
          text: label,
          size: 'sm',
          color: '#475569',
          flex: 0,
        },
        {
          type: 'text',
          text: value,
          size: 'sm',
          color: color,
          align: 'end',
          weight: isBold ? 'bold' : 'regular',
        },
      ],
    };
  }
}
