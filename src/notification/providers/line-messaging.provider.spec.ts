import { HttpService } from '@nestjs/axios';
import { ConfigService } from '@nestjs/config';
import { Test, TestingModule } from '@nestjs/testing';
import { LineMessagingProvider } from './line-messaging.provider';
import { NotificationPayload } from '../interfaces/notification-provider.interface';

describe('LineMessagingProvider', () => {
  let provider: LineMessagingProvider;

  const mockHttpService = {
    axiosRef: {
      post: jest.fn(),
    },
  };

  const mockConfigService = {
    get: jest.fn(),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        LineMessagingProvider,
        {
          provide: HttpService,
          useValue: mockHttpService,
        },
        {
          provide: ConfigService,
          useValue: mockConfigService,
        },
      ],
    }).compile();

    provider = module.get<LineMessagingProvider>(LineMessagingProvider);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  it('should be defined', () => {
    expect(provider).toBeDefined();
    expect(provider.channel).toBe('line');
  });

  const testPayload: NotificationPayload = {
    patientName: 'Mr. Bob Smith',
    planName: 'Recovery Plan',
    bodyPart: 'Knee',
    aiScore: 85,
    qomScore: 90,
    ptScore: 8,
    ptReview: 'Good progress, keep it up!',
  };

  const testLineUserId = 'U1234567890abcdef1234567890abcdef';

  describe('send', () => {
    it('sends a Flex Message via LINE Push API', async () => {
      mockConfigService.get.mockReturnValue('test-channel-token');
      mockHttpService.axiosRef.post.mockResolvedValue({ status: 200 });

      await provider.send(testLineUserId, testPayload);

      expect(mockHttpService.axiosRef.post).toHaveBeenCalledWith(
        'https://api.line.me/v2/bot/message/push',
        expect.objectContaining({
          to: testLineUserId,
          messages: expect.arrayContaining([
            expect.objectContaining({
              type: 'flex',
              altText: expect.stringContaining('Knee'),
            }),
          ]),
        }),
        expect.objectContaining({
          headers: {
            'Content-Type': 'application/json',
            Authorization: 'Bearer test-channel-token',
          },
          timeout: 10000,
        }),
      );
    });

    it('skips sending when LINE_CHANNEL_ACCESS_TOKEN is not configured', async () => {
      mockConfigService.get.mockReturnValue(undefined);

      await provider.send(testLineUserId, testPayload);

      expect(mockHttpService.axiosRef.post).not.toHaveBeenCalled();
    });

    it('does not throw when LINE API returns an error', async () => {
      mockConfigService.get.mockReturnValue('test-channel-token');
      mockHttpService.axiosRef.post.mockRejectedValue(
        new Error('LINE API error: 400 Bad Request'),
      );

      await expect(
        provider.send(testLineUserId, testPayload),
      ).resolves.not.toThrow();
    });

    it('does not throw on network timeout', async () => {
      mockConfigService.get.mockReturnValue('test-channel-token');
      mockHttpService.axiosRef.post.mockRejectedValue(
        new Error('timeout of 10000ms exceeded'),
      );

      await expect(
        provider.send(testLineUserId, testPayload),
      ).resolves.not.toThrow();
    });

    it('builds Flex Message with correct score fields', async () => {
      mockConfigService.get.mockReturnValue('test-channel-token');
      mockHttpService.axiosRef.post.mockResolvedValue({ status: 200 });

      await provider.send(testLineUserId, testPayload);

      const callArgs = mockHttpService.axiosRef.post.mock.calls[0];
      const body = callArgs[1];
      const flexMessage = body.messages[0];

      expect(flexMessage.type).toBe('flex');
      expect(flexMessage.altText).toContain(
        'ผลการประเมินกายภาพบำบัดของ คุณ Mr. Bob Smith',
      );
      expect(flexMessage.contents.type).toBe('bubble');
      expect(flexMessage.contents.body).toBeDefined();

      // Verify the body contains score rows
      const bodyContents = flexMessage.contents.body.contents;
      const bodyText = JSON.stringify(bodyContents);
      expect(bodyText).toContain('คะแนน AI');
      expect(bodyText).toContain('คะแนน QOM');
      expect(bodyText).toContain('คะแนนจากนักกายภาพ');
      expect(bodyText).toContain('Good progress');
    });

    it('handles ptName formatting correctly in Flex Message', async () => {
      mockConfigService.get.mockReturnValue('test-channel-token');
      mockHttpService.axiosRef.post.mockResolvedValue({ status: 200 });

      // Case 1: ptName not provided -> defaults to 'นักกายภาพบำบัด'
      await provider.send(testLineUserId, testPayload);
      let callArgs = mockHttpService.axiosRef.post.mock.calls[0];
      let flexMessage = callArgs[1].messages[0];
      let headerText = JSON.stringify(flexMessage.contents.header.contents);
      expect(headerText).toContain('ผู้ประเมิน: นักกายภาพบำบัด');

      // Case 2: ptName provided without prefix -> prepends 'กภ. '
      mockHttpService.axiosRef.post.mockClear();
      await provider.send(testLineUserId, {
        ...testPayload,
        ptName: 'สมชาย มั่นคง',
      });
      callArgs = mockHttpService.axiosRef.post.mock.calls[0];
      flexMessage = callArgs[1].messages[0];
      headerText = JSON.stringify(flexMessage.contents.header.contents);
      expect(headerText).toContain('ผู้ประเมิน: กภ. สมชาย มั่นคง');

      // Case 3: ptName provided with 'กภ.' prefix -> uses as is
      mockHttpService.axiosRef.post.mockClear();
      await provider.send(testLineUserId, {
        ...testPayload,
        ptName: 'กภ. สมหญิง ใจดี',
      });
      callArgs = mockHttpService.axiosRef.post.mock.calls[0];
      flexMessage = callArgs[1].messages[0];
      headerText = JSON.stringify(flexMessage.contents.header.contents);
      expect(headerText).toContain('ผู้ประเมิน: กภ. สมหญิง ใจดี');
    });

    it('handles null AI and QOM scores gracefully', async () => {
      mockConfigService.get.mockReturnValue('test-channel-token');
      mockHttpService.axiosRef.post.mockResolvedValue({ status: 200 });

      const payloadWithNulls: NotificationPayload = {
        ...testPayload,
        aiScore: null,
        qomScore: null,
      };

      await provider.send(testLineUserId, payloadWithNulls);

      const callArgs = mockHttpService.axiosRef.post.mock.calls[0];
      const bodyText = JSON.stringify(callArgs[1]);
      expect(bodyText).toContain('N/A');
    });
  });
});
