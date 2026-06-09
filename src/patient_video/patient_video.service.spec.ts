import { HttpService } from '@nestjs/axios';
import {
  BadRequestException,
  ForbiddenException,
  NotFoundException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { body_part_type } from 'src/enum/body_part_type.enum';
import { patient } from 'src/patient/entities/patient.entity';
import { PlanItem } from 'src/plan_item/entities/plan_item.entity';
import { planing } from 'src/planing/entities/planing.entity';
import { pt } from 'src/pt/entities/pt.entity';
import { PtVideo } from 'src/pt_video/entities/pt_video.entity';
import { RoleEnum } from 'src/users/enums/role.enum';
import { PatientVideoService } from './patient_video.service';
import { PatientVideo } from './entities/patient_video.entity';
import { NotificationService } from 'src/notification/notification.service';

describe('PatientVideoService', () => {
  let service: PatientVideoService;

  const mockPatientVideoRepository = {
    create: jest.fn(),
    save: jest.fn(),
    find: jest.fn(),
    findOne: jest.fn(),
    update: jest.fn(),
    delete: jest.fn(),
    findOneBy: jest.fn(),
    createQueryBuilder: jest.fn(),
  };

  const mockPatientRepository = {
    findOne: jest.fn(),
  };

  const mockPlanningRepository = {
    findOne: jest.fn(),
  };

  const mockPlanItemRepository = {
    findOne: jest.fn(),
  };

  const mockPtVideoRepository = {
    findOne: jest.fn(),
  };

  const mockPtRepository = {
    findOne: jest.fn(),
  };

  const mockHttpService = {
    axiosRef: {
      post: jest.fn(),
    },
  };

  const mockConfigService = {
    get: jest.fn(),
  };

  const mockNotificationService = {
    notifyPatientReview: jest.fn().mockResolvedValue(undefined),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        PatientVideoService,
        {
          provide: getRepositoryToken(PatientVideo),
          useValue: mockPatientVideoRepository,
        },
        {
          provide: getRepositoryToken(patient),
          useValue: mockPatientRepository,
        },
        {
          provide: getRepositoryToken(planing),
          useValue: mockPlanningRepository,
        },
        {
          provide: getRepositoryToken(PlanItem),
          useValue: mockPlanItemRepository,
        },
        {
          provide: getRepositoryToken(PtVideo),
          useValue: mockPtVideoRepository,
        },
        {
          provide: getRepositoryToken(pt),
          useValue: mockPtRepository,
        },
        {
          provide: HttpService,
          useValue: mockHttpService,
        },
        {
          provide: ConfigService,
          useValue: mockConfigService,
        },
        {
          provide: NotificationService,
          useValue: mockNotificationService,
        },
      ],
    }).compile();

    service = module.get<PatientVideoService>(PatientVideoService);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('create', () => {
    it('creates a patient video for the owning patient', async () => {
      const queueSpy = jest
        .spyOn(service as any, 'queueBackgroundAnalysis')
        .mockImplementation(() => undefined);
      const createDto = { body_part: body_part_type.Knee, pain_score: 5 };
      const userId = 1;
      const videoPath = '/path/to/video.mp4';
      const mockPatient = { id: 11, user_id: userId };
      const mockCreatedVideo = {
        id: 1,
        ...createDto,
        patient_id: 11,
        video_url: videoPath,
      };

      mockPatientRepository.findOne.mockResolvedValue(mockPatient);
      mockPatientVideoRepository.create.mockReturnValue(mockCreatedVideo);
      mockPatientVideoRepository.save.mockResolvedValue(mockCreatedVideo);
      mockPatientVideoRepository.findOneBy.mockResolvedValue(mockCreatedVideo);

      const result = await service.create(
        createDto,
        userId,
        videoPath,
        RoleEnum.Patient,
      );

      expect(result).toEqual(mockCreatedVideo);
      expect(mockPatientVideoRepository.save).toHaveBeenCalledWith(
        mockCreatedVideo,
      );
      expect(queueSpy).toHaveBeenCalledWith(1, createDto, videoPath, null);
    });

    it('assigns PT and plan item context from planning', async () => {
      const queueSpy = jest
        .spyOn(service as any, 'queueBackgroundAnalysis')
        .mockImplementation(() => undefined);
      const createDto = {
        body_part: body_part_type.Knee,
        planing_id: 5,
      };
      const mockPatient = { id: 11, user_id: 1 };
      const mockPlan = { id: 5, patient_id: 11, pt_id: 44 };
      const mockPlanItem = {
        id: 8,
        planing_id: 5,
        body_part: body_part_type.Knee,
        pt_video_id: 9,
      };
      const mockPtVideo = { id: 9, target_angle: 120 };
      const mockCreatedVideo = {
        id: 1,
        patient_id: 11,
        pt_id: 44,
        planing_id: 5,
        plan_item_id: 8,
        video_url: '/video.mp4',
        body_part: body_part_type.Knee,
      };

      mockPatientRepository.findOne.mockResolvedValue(mockPatient);
      mockPlanningRepository.findOne.mockResolvedValue(mockPlan);
      mockPlanItemRepository.findOne.mockResolvedValue(mockPlanItem);
      mockPtVideoRepository.findOne.mockResolvedValue(mockPtVideo);
      mockPatientVideoRepository.create.mockReturnValue(mockCreatedVideo);
      mockPatientVideoRepository.save.mockResolvedValue(mockCreatedVideo);
      mockPatientVideoRepository.findOneBy.mockResolvedValue(mockCreatedVideo);

      const result = await service.create(
        createDto,
        1,
        '/video.mp4',
        RoleEnum.Patient,
      );

      expect(result).toEqual(mockCreatedVideo);
      expect(mockPatientVideoRepository.create).toHaveBeenCalledWith(
        expect.objectContaining({
          patient_id: 11,
          pt_id: 44,
          planing_id: 5,
          plan_item_id: 8,
        }),
      );
      expect(queueSpy).toHaveBeenCalledWith(1, createDto, '/video.mp4', 120);
    });

    it('throws when a non-patient tries to upload', async () => {
      await expect(
        service.create(
          { body_part: body_part_type.Knee },
          1,
          '/video.mp4',
          RoleEnum.PT,
        ),
      ).rejects.toThrow(
        new ForbiddenException('Only patients can upload patient videos'),
      );
    });

    it('throws when patient profile is missing', async () => {
      mockPatientRepository.findOne.mockResolvedValue(null);

      await expect(
        service.create(
          { body_part: body_part_type.Knee },
          999,
          '/video.mp4',
          RoleEnum.Patient,
        ),
      ).rejects.toThrow(
        new NotFoundException('Patient profile not found for this user'),
      );
    });

    it('throws when planning does not exist', async () => {
      mockPatientRepository.findOne.mockResolvedValue({ id: 11, user_id: 1 });
      mockPlanningRepository.findOne.mockResolvedValue(null);

      await expect(
        service.create(
          { body_part: body_part_type.Knee, planing_id: 5 },
          1,
          '/video.mp4',
          RoleEnum.Patient,
        ),
      ).rejects.toThrow(new NotFoundException('Planing not found'));
    });

    it('throws when planning belongs to another patient', async () => {
      mockPatientRepository.findOne.mockResolvedValue({ id: 11, user_id: 1 });
      mockPlanningRepository.findOne.mockResolvedValue({
        id: 5,
        patient_id: 99,
        pt_id: 44,
      });

      await expect(
        service.create(
          { body_part: body_part_type.Knee, planing_id: 5 },
          1,
          '/video.mp4',
          RoleEnum.Patient,
        ),
      ).rejects.toThrow(
        new ForbiddenException('Planing does not belong to this patient'),
      );
    });

    it('throws when plan item body part does not match upload body part', async () => {
      mockPatientRepository.findOne.mockResolvedValue({ id: 11, user_id: 1 });
      mockPlanItemRepository.findOne.mockResolvedValue({
        id: 8,
        planing_id: 5,
        body_part: body_part_type.Elbow,
      });
      mockPlanningRepository.findOne.mockResolvedValue({
        id: 5,
        patient_id: 11,
        pt_id: 44,
      });

      await expect(
        service.create(
          {
            body_part: body_part_type.Knee,
            plan_item_id: 8,
          },
          1,
          '/video.mp4',
          RoleEnum.Patient,
        ),
      ).rejects.toThrow(
        new BadRequestException(
          'body_part does not match the specified plan item',
        ),
      );
    });
  });

  describe('findAll', () => {
    it('scopes patient queries to the owning patient id', async () => {
      const patientProfile = { id: 7, user_id: 1 };
      const mockVideos = [{ id: 1, patient_id: 7 }];

      mockPatientRepository.findOne.mockResolvedValue(patientProfile);
      mockPatientVideoRepository.find.mockResolvedValue(mockVideos);

      const result = await service.findAll({}, 1, RoleEnum.Patient);

      expect(result).toEqual(mockVideos);
      expect(mockPatientVideoRepository.find).toHaveBeenCalledWith({
        where: { patient_id: 7 },
        order: { upload_date: 'DESC' },
      });
    });

    it('rejects patient queries for another patient id', async () => {
      mockPatientRepository.findOne.mockResolvedValue({ id: 7, user_id: 1 });

      await expect(
        service.findAll({ patient_id: 8 }, 1, RoleEnum.Patient),
      ).rejects.toThrow(
        new ForbiddenException('Patients can only access their own videos'),
      );
    });

    it('scopes PT queries to assigned videos', async () => {
      mockPtRepository.findOne.mockResolvedValue({ id: 9, user_id: 2 });
      mockPatientVideoRepository.find.mockResolvedValue([{ id: 1, pt_id: 9 }]);

      await service.findAll({}, 2, RoleEnum.PT);

      expect(mockPatientVideoRepository.find).toHaveBeenCalledWith({
        where: { pt_id: 9 },
        order: { upload_date: 'DESC' },
      });
    });

    it('allows admin filters to pass through', async () => {
      mockPatientVideoRepository.find.mockResolvedValue([{ id: 1 }]);

      await service.findAll({ patient_id: 7, pt_id: 9 }, 10, RoleEnum.Admin);

      expect(mockPatientVideoRepository.find).toHaveBeenCalledWith({
        where: { patient_id: 7, pt_id: 9 },
        order: { upload_date: 'DESC' },
      });
    });
  });

  describe('findOne', () => {
    it('returns a video for the owning patient', async () => {
      mockPatientRepository.findOne.mockResolvedValue({ id: 7, user_id: 1 });
      mockPatientVideoRepository.findOneBy.mockResolvedValue({
        id: 1,
        patient_id: 7,
        ai_score: 88,
      });

      const result = await service.findOne(1, 1, RoleEnum.Patient);

      expect(result).toEqual({
        id: 1,
        patient_id: 7,
        ai_score: 88,
      });
    });

    it('throws when PT reads an unassigned video', async () => {
      mockPtRepository.findOne.mockResolvedValue({ id: 9, user_id: 2 });
      mockPatientVideoRepository.findOneBy.mockResolvedValue({
        id: 1,
        patient_id: 7,
        pt_id: 11,
      });

      await expect(service.findOne(1, 2, RoleEnum.PT)).rejects.toThrow(
        new ForbiddenException('PT can only access assigned patient videos'),
      );
    });
  });

  describe('progressVideo', () => {
    it('checks access before running the progress query', async () => {
      mockPatientRepository.findOne.mockResolvedValue({ id: 7, user_id: 1 });
      mockPlanItemRepository.findOne.mockResolvedValue({
        id: 123,
        planing: { id: 5, patient_id: 7, pt_id: 9 },
      });

      const mockProgress = [{ analyze_date: '2024-01-01', progress: 75 }];
      const mockQueryBuilder = {
        select: jest.fn().mockReturnThis(),
        addSelect: jest.fn().mockReturnThis(),
        where: jest.fn().mockReturnThis(),
        groupBy: jest.fn().mockReturnThis(),
        orderBy: jest.fn().mockReturnThis(),
        getRawMany: jest.fn().mockResolvedValue(mockProgress),
      };

      mockPatientVideoRepository.createQueryBuilder.mockReturnValue(
        mockQueryBuilder,
      );

      const result = await service.progressVideo(123, 1, RoleEnum.Patient);

      expect(result).toEqual(mockProgress);
      expect(mockPlanItemRepository.findOne).toHaveBeenCalledWith({
        where: { id: 123 },
        relations: ['planing'],
      });
    });
  });

  describe('update', () => {
    it('allows the owning patient to update the video', async () => {
      mockPatientRepository.findOne.mockResolvedValue({ id: 7, user_id: 1 });
      mockPatientVideoRepository.findOneBy.mockResolvedValue({
        id: 1,
        patient_id: 7,
      });
      mockPatientVideoRepository.update.mockResolvedValue({ affected: 1 });

      const result = await service.update(
        1,
        { pain_score: 7 },
        1,
        RoleEnum.Patient,
      );

      expect(result).toEqual({ affected: 1 });
    });

    it('rejects PT updates', async () => {
      mockPatientVideoRepository.findOneBy.mockResolvedValue({
        id: 1,
        patient_id: 7,
        pt_id: 9,
      });

      await expect(
        service.update(1, { pain_score: 7 }, 2, RoleEnum.PT),
      ).rejects.toThrow(
        new ForbiddenException(
          'Only the owning patient or admin can modify this video',
        ),
      );
    });
  });

  describe('ptReview', () => {
    it('updates PT review for the assigned PT', async () => {
      mockPtRepository.findOne.mockResolvedValue({ id: 9, user_id: 2 });
      mockPatientVideoRepository.findOneBy
        .mockResolvedValueOnce({ id: 1, pt_id: 9 })
        .mockResolvedValueOnce({
          id: 1,
          pt_id: 9,
          pt_score: 8,
          pt_review: 'Good progress',
        });
      mockPatientVideoRepository.update.mockResolvedValue({ affected: 1 });

      const result = await service.ptReview(1, 2, 8, 'Good progress');

      expect(result).toEqual({
        id: 1,
        pt_id: 9,
        pt_score: 8,
        pt_review: 'Good progress',
      });
      expect(mockPatientVideoRepository.update).toHaveBeenCalledWith(1, {
        pt_score: 8,
        pt_review: 'Good progress',
        reviewed_at: expect.any(Date),
      });
    });

    it('rejects PT review for another PT assignment', async () => {
      mockPtRepository.findOne.mockResolvedValue({ id: 9, user_id: 2 });
      mockPatientVideoRepository.findOneBy.mockResolvedValue({
        id: 1,
        pt_id: 12,
      });

      await expect(service.ptReview(1, 2, 8, 'Good')).rejects.toThrow(
        new ForbiddenException('Not your patient'),
      );
    });

    it('triggers notification after successful review', async () => {
      mockPtRepository.findOne.mockResolvedValue({ id: 9, user_id: 2 });
      mockPatientVideoRepository.findOneBy
        .mockResolvedValueOnce({
          id: 1,
          pt_id: 9,
          patient_id: 7,
          body_part: 'Knee',
        })
        .mockResolvedValueOnce({
          id: 1,
          pt_id: 9,
          patient_id: 7,
          body_part: 'Knee',
          pt_score: 8,
          pt_review: 'Great',
        });
      mockPatientVideoRepository.update.mockResolvedValue({ affected: 1 });

      await service.ptReview(1, 2, 8, 'Great');

      // sendReviewNotification is called via setImmediate, verify it was invoked
      // by checking the private method was called (spy on sendReviewNotification)
      const sendSpy = jest.spyOn(service as any, 'sendReviewNotification');
      // Re-run to check spy
      mockPatientVideoRepository.findOneBy
        .mockResolvedValueOnce({
          id: 1,
          pt_id: 9,
          patient_id: 7,
          body_part: 'Knee',
        })
        .mockResolvedValueOnce({
          id: 1,
          pt_id: 9,
          patient_id: 7,
          body_part: 'Knee',
          pt_score: 8,
          pt_review: 'Great',
        });
      await service.ptReview(1, 2, 8, 'Great');
      expect(sendSpy).toHaveBeenCalled();
    });

    it('passes PT full_name as ptName in notification payload', async () => {
      mockPtRepository.findOne.mockResolvedValue({
        id: 9,
        user_id: 2,
        full_name: 'กภ. วิชัย รักเรียน',
      });
      mockPatientVideoRepository.findOneBy
        .mockResolvedValueOnce({
          id: 1,
          pt_id: 9,
          patient_id: 7,
          body_part: 'Knee',
        })
        .mockResolvedValueOnce({
          id: 1,
          pt_id: 9,
          patient_id: 7,
          body_part: 'Knee',
          pt_score: 8,
          pt_review: 'Great progress!',
        });
      mockPatientVideoRepository.update.mockResolvedValue({ affected: 1 });

      mockNotificationService.notifyPatientReview.mockClear();
      await service.ptReview(1, 2, 8, 'Great progress!');

      // Yield execution to event loop for setImmediate notification callback
      await new Promise((resolve) => setImmediate(resolve));

      expect(mockNotificationService.notifyPatientReview).toHaveBeenCalledWith(
        7,
        expect.objectContaining({
          ptName: 'กภ. วิชัย รักเรียน',
          ptScore: 8,
          ptReview: 'Great progress!',
        }),
      );
    });

    it('returns review result even when notification service throws', async () => {
      mockPtRepository.findOne.mockResolvedValue({ id: 9, user_id: 2 });
      mockPatientVideoRepository.findOneBy
        .mockResolvedValueOnce({ id: 1, pt_id: 9, patient_id: 7 })
        .mockResolvedValueOnce({
          id: 1,
          pt_id: 9,
          patient_id: 7,
          pt_score: 8,
          pt_review: 'Good',
        });
      mockPatientVideoRepository.update.mockResolvedValue({ affected: 1 });
      mockNotificationService.notifyPatientReview.mockRejectedValue(
        new Error('Notification failed'),
      );

      // ptReview should still return successfully because notification is async (setImmediate)
      const result = await service.ptReview(1, 2, 8, 'Good');
      expect(result).toEqual(expect.objectContaining({ id: 1, pt_score: 8 }));
    });
  });

  describe('reanalyze', () => {
    it('allows admin reanalysis', async () => {
      mockPatientVideoRepository.findOneBy
        .mockResolvedValueOnce({
          id: 1,
          patient_id: 7,
          pt_id: 9,
          body_part: body_part_type.Knee,
        })
        .mockResolvedValueOnce({
          id: 1,
          patient_id: 7,
          pt_id: 9,
          body_part: body_part_type.Knee,
          ai_score: 90,
        });
      mockPatientVideoRepository.update.mockResolvedValue({ affected: 1 });

      const result = await service.reanalyze(1, 10, RoleEnum.Admin);

      expect(result.id).toBe(1);
      expect(mockPatientVideoRepository.update).toHaveBeenCalled();
    });
  });

  describe('remove', () => {
    it('allows the owning patient to delete the video', async () => {
      mockPatientRepository.findOne.mockResolvedValue({ id: 7, user_id: 1 });
      mockPatientVideoRepository.findOneBy.mockResolvedValue({
        id: 1,
        patient_id: 7,
      });
      mockPatientVideoRepository.delete.mockResolvedValue({ affected: 1 });

      const result = await service.remove(1, 1, RoleEnum.Patient);

      expect(result).toEqual({ affected: 1 });
      expect(mockPatientVideoRepository.delete).toHaveBeenCalledWith(1);
    });

    it('throws when video is missing', async () => {
      mockPatientVideoRepository.findOneBy.mockResolvedValue(null);

      await expect(service.remove(999, 1, RoleEnum.Patient)).rejects.toThrow(
        new NotFoundException('Video not found'),
      );
    });
  });
});
