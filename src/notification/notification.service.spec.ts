import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { patient } from 'src/patient/entities/patient.entity';
import { NotificationService } from './notification.service';
import { LineMessagingProvider } from './providers/line-messaging.provider';
import { SmtpEmailProvider } from './providers/smtp-email.provider';

describe('NotificationService', () => {
  let service: NotificationService;

  const mockPatientRepository = {
    findOne: jest.fn(),
  };

  const mockLineProvider = {
    channel: 'line',
    send: jest.fn(),
  };

  const mockEmailProvider = {
    channel: 'email',
    send: jest.fn(),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        NotificationService,
        {
          provide: getRepositoryToken(patient),
          useValue: mockPatientRepository,
        },
        {
          provide: LineMessagingProvider,
          useValue: mockLineProvider,
        },
        {
          provide: SmtpEmailProvider,
          useValue: mockEmailProvider,
        },
      ],
    }).compile();

    service = module.get<NotificationService>(NotificationService);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  const basePayload = {
    patientName: '',
    planName: 'Recovery Plan',
    bodyPart: 'Knee',
    aiScore: 85,
    qomScore: 90,
    ptScore: 8,
    ptReview: 'Good progress',
  };

  describe('notifyPatientReview', () => {
    it('sends LINE notification when patient has line_user_id', async () => {
      const mockPatient = {
        id: 1,
        full_name: 'Mr. Bob Smith',
        line_user_id: 'U1234567890abcdef1234567890abcdef',
        user: { email: 'bob@email.com' },
      };
      mockPatientRepository.findOne.mockResolvedValue(mockPatient);
      mockLineProvider.send.mockResolvedValue(undefined);
      mockEmailProvider.send.mockResolvedValue(undefined);

      await service.notifyPatientReview(1, basePayload);

      expect(mockPatientRepository.findOne).toHaveBeenCalledWith({
        where: { id: 1 },
        relations: ['user'],
      });
      expect(mockLineProvider.send).toHaveBeenCalledWith(
        'U1234567890abcdef1234567890abcdef',
        expect.objectContaining({
          patientName: 'Mr. Bob Smith',
          ptScore: 8,
          bodyPart: 'Knee',
        }),
      );
    });

    it('skips LINE notification when patient has no line_user_id', async () => {
      const mockPatient = {
        id: 1,
        full_name: 'Mr. Bob Smith',
        line_user_id: null,
        user: { email: 'bob@email.com' },
      };
      mockPatientRepository.findOne.mockResolvedValue(mockPatient);
      mockEmailProvider.send.mockResolvedValue(undefined);

      await service.notifyPatientReview(1, basePayload);

      expect(mockLineProvider.send).not.toHaveBeenCalled();
    });

    it('sends email notification when patient has user.email', async () => {
      const mockPatient = {
        id: 1,
        full_name: 'Mr. Bob Smith',
        line_user_id: null,
        user: { email: 'bob@email.com' },
      };
      mockPatientRepository.findOne.mockResolvedValue(mockPatient);
      mockEmailProvider.send.mockResolvedValue(undefined);

      await service.notifyPatientReview(1, basePayload);

      expect(mockEmailProvider.send).toHaveBeenCalledWith(
        'bob@email.com',
        expect.objectContaining({
          patientName: 'Mr. Bob Smith',
          ptScore: 8,
          bodyPart: 'Knee',
        }),
      );
    });

    it('skips email notification when patient has no email', async () => {
      const mockPatient = {
        id: 1,
        full_name: 'Mr. Bob Smith',
        line_user_id: 'U1234567890abcdef1234567890abcdef',
        user: null,
      };
      mockPatientRepository.findOne.mockResolvedValue(mockPatient);
      mockLineProvider.send.mockResolvedValue(undefined);

      await service.notifyPatientReview(1, basePayload);

      expect(mockEmailProvider.send).not.toHaveBeenCalled();
    });

    it('dispatches both LINE and email when both are available', async () => {
      const mockPatient = {
        id: 1,
        full_name: 'Mr. Bob Smith',
        line_user_id: 'U1234567890abcdef1234567890abcdef',
        user: { email: 'bob@email.com' },
      };
      mockPatientRepository.findOne.mockResolvedValue(mockPatient);
      mockLineProvider.send.mockResolvedValue(undefined);
      mockEmailProvider.send.mockResolvedValue(undefined);

      await service.notifyPatientReview(1, basePayload);

      expect(mockLineProvider.send).toHaveBeenCalledTimes(1);
      expect(mockEmailProvider.send).toHaveBeenCalledTimes(1);
    });

    it('does not throw when patient is not found', async () => {
      mockPatientRepository.findOne.mockResolvedValue(null);

      await expect(
        service.notifyPatientReview(999, basePayload),
      ).resolves.not.toThrow();

      expect(mockLineProvider.send).not.toHaveBeenCalled();
      expect(mockEmailProvider.send).not.toHaveBeenCalled();
    });

    it('does not throw when LINE provider fails', async () => {
      const mockPatient = {
        id: 1,
        full_name: 'Mr. Bob Smith',
        line_user_id: 'U1234567890abcdef1234567890abcdef',
        user: { email: 'bob@email.com' },
      };
      mockPatientRepository.findOne.mockResolvedValue(mockPatient);
      mockLineProvider.send.mockRejectedValue(new Error('LINE API down'));

      await expect(
        service.notifyPatientReview(1, basePayload),
      ).resolves.not.toThrow();
    });

    it('does not throw when email provider fails', async () => {
      const mockPatient = {
        id: 1,
        full_name: 'Mr. Bob Smith',
        line_user_id: null,
        user: { email: 'bob@email.com' },
      };
      mockPatientRepository.findOne.mockResolvedValue(mockPatient);
      mockEmailProvider.send.mockRejectedValue(
        new Error('SMTP error'),
      );

      await expect(
        service.notifyPatientReview(1, basePayload),
      ).resolves.not.toThrow();
    });

    it('enriches payload with patient full_name', async () => {
      const mockPatient = {
        id: 1,
        full_name: 'Mr. Bob Smith',
        line_user_id: 'Uabcdef1234567890abcdef1234567890',
        user: { email: 'bob@email.com' },
      };
      mockPatientRepository.findOne.mockResolvedValue(mockPatient);
      mockLineProvider.send.mockResolvedValue(undefined);
      mockEmailProvider.send.mockResolvedValue(undefined);

      await service.notifyPatientReview(1, {
        ...basePayload,
        patientName: '',
      });

      expect(mockLineProvider.send).toHaveBeenCalledWith(
        'Uabcdef1234567890abcdef1234567890',
        expect.objectContaining({
          patientName: 'Mr. Bob Smith',
        }),
      );
      expect(mockEmailProvider.send).toHaveBeenCalledWith(
        'bob@email.com',
        expect.objectContaining({
          patientName: 'Mr. Bob Smith',
        }),
      );
    });
  });
});

