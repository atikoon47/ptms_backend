import { ConfigService } from '@nestjs/config';
import { Test, TestingModule } from '@nestjs/testing';
import { SmtpEmailProvider } from './smtp-email.provider';
import { NotificationPayload } from '../interfaces/notification-provider.interface';

// Mock the nodemailer module
const mockSendMail = jest.fn();
jest.mock('nodemailer', () => ({
  createTransport: jest.fn().mockImplementation(() => ({
    sendMail: mockSendMail,
  })),
}));

describe('SmtpEmailProvider', () => {
  let provider: SmtpEmailProvider;

  const mockConfigService = {
    get: jest.fn(),
  };

  const testPayload: NotificationPayload = {
    patientName: 'Mr. Bob Smith',
    planName: 'Recovery Plan',
    bodyPart: 'Knee',
    aiScore: 85,
    qomScore: 90,
    ptScore: 8,
    ptReview: 'Good progress, keep it up!',
  };

  const testEmail = 'patient@example.com';

  describe('when SMTP is configured', () => {
    beforeEach(async () => {
      mockConfigService.get.mockImplementation((key: string) => {
        if (key === 'SMTP_HOST') return 'smtp.gmail.com';
        if (key === 'SMTP_PORT') return 587;
        if (key === 'SMTP_USER') return 'ptms@gmail.com';
        if (key === 'SMTP_PASS') return 'secretpassword';
        if (key === 'SMTP_FROM_EMAIL') return 'pt@clinic.com';
        return undefined;
      });

      const module: TestingModule = await Test.createTestingModule({
        providers: [
          SmtpEmailProvider,
          {
            provide: ConfigService,
            useValue: mockConfigService,
          },
        ],
      }).compile();

      provider = module.get<SmtpEmailProvider>(SmtpEmailProvider);
    });

    afterEach(() => {
      jest.clearAllMocks();
    });

    it('should be defined', () => {
      expect(provider).toBeDefined();
      expect(provider.channel).toBe('email');
    });

    it('sends a plain text email via Nodemailer', async () => {
      mockSendMail.mockResolvedValue({ messageId: 'msg-123' });

      await provider.send(testEmail, testPayload);

      expect(mockSendMail).toHaveBeenCalledWith(
        expect.objectContaining({
          from: 'pt@clinic.com',
          to: testEmail,
          subject: expect.stringContaining('Knee'),
          text: expect.stringContaining('Mr. Bob Smith'),
        }),
      );
    });

    it('includes all score fields in the email body', async () => {
      mockSendMail.mockResolvedValue({ messageId: 'msg-123' });

      await provider.send(testEmail, testPayload);

      const callArgs = mockSendMail.mock.calls[0][0];
      expect(callArgs.text).toContain('85');
      expect(callArgs.text).toContain('90');
      expect(callArgs.text).toContain('8 / 10');
      expect(callArgs.text).toContain('Good progress');
    });

    it('handles null AI and QOM scores as N/A', async () => {
      mockSendMail.mockResolvedValue({ messageId: 'msg-123' });

      await provider.send(testEmail, {
        ...testPayload,
        aiScore: null,
        qomScore: null,
      });

      const callArgs = mockSendMail.mock.calls[0][0];
      expect(callArgs.text).toContain('N/A');
    });

    it('includes portal URL when provided', async () => {
      mockSendMail.mockResolvedValue({ messageId: 'msg-123' });

      await provider.send(testEmail, {
        ...testPayload,
        portalUrl: 'https://ptms.app/report/123',
      });

      const callArgs = mockSendMail.mock.calls[0][0];
      expect(callArgs.text).toContain('https://ptms.app/report/123');
    });

    it('uses SMTP_USER as default from email when SMTP_FROM_EMAIL is not set', async () => {
      mockConfigService.get.mockImplementation((key: string) => {
        if (key === 'SMTP_HOST') return 'smtp.gmail.com';
        if (key === 'SMTP_PORT') return 587;
        if (key === 'SMTP_USER') return 'ptms@gmail.com';
        if (key === 'SMTP_PASS') return 'secretpassword';
        return undefined;
      });

      // Recreate provider with the updated config
      const module: TestingModule = await Test.createTestingModule({
        providers: [
          SmtpEmailProvider,
          {
            provide: ConfigService,
            useValue: mockConfigService,
          },
        ],
      }).compile();

      const freshProvider =
        module.get<SmtpEmailProvider>(SmtpEmailProvider);
      mockSendMail.mockResolvedValue({ messageId: 'msg-456' });

      await freshProvider.send(testEmail, testPayload);

      expect(mockSendMail).toHaveBeenCalledWith(
        expect.objectContaining({
          from: 'ptms@gmail.com',
        }),
      );
    });

    it('does not throw when Nodemailer returns an error', async () => {
      mockSendMail.mockRejectedValue(new Error('SMTP Error'));

      await expect(
        provider.send(testEmail, testPayload),
      ).resolves.not.toThrow();
    });

    it('formats ptName correctly in email body', async () => {
      mockSendMail.mockResolvedValue({ messageId: 'msg-789' });

      // Without prefix
      await provider.send(testEmail, {
        ...testPayload,
        ptName: 'สมชาย มั่นคง',
      });

      let callArgs = mockSendMail.mock.calls[0][0];
      expect(callArgs.text).toContain('กภ. สมชาย มั่นคง');

      // With prefix already
      mockSendMail.mockClear();
      await provider.send(testEmail, {
        ...testPayload,
        ptName: 'กภ. สมหญิง ใจดี',
      });

      callArgs = mockSendMail.mock.calls[0][0];
      expect(callArgs.text).toContain('กภ. สมหญิง ใจดี');
    });
  });

  describe('when SMTP is NOT configured', () => {
    beforeEach(async () => {
      mockConfigService.get.mockReturnValue(undefined);

      const module: TestingModule = await Test.createTestingModule({
        providers: [
          SmtpEmailProvider,
          {
            provide: ConfigService,
            useValue: mockConfigService,
          },
        ],
      }).compile();

      provider = module.get<SmtpEmailProvider>(SmtpEmailProvider);
    });

    afterEach(() => {
      jest.clearAllMocks();
    });

    it('skips sending when SMTP host is not configured', async () => {
      await provider.send(testEmail, testPayload);

      expect(mockSendMail).not.toHaveBeenCalled();
    });
  });
});
