import { Test, TestingModule } from '@nestjs/testing';
import { PatientVideoService } from './patient_video.service';
import { getRepositoryToken } from '@nestjs/typeorm';
import { PatientVideo } from './entities/patient_video.entity';
import { patient } from 'src/patient/entities/patient.entity';
import { planing } from 'src/planing/entities/planing.entity';
import { PlanItem } from 'src/plan_item/entities/plan_item.entity';
import { PtVideo } from 'src/pt_video/entities/pt_video.entity';
import { pt } from 'src/pt/entities/pt.entity';
import { HttpService } from '@nestjs/axios';
import { NotFoundException, ForbiddenException } from '@nestjs/common';
import { body_part_type } from 'src/enum/body_part_type.enum';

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

  describe('create (upload video)', () => {
    it('should successfully create a patient video record', async () => {
      const createDto = { body_part: body_part_type.Knee, pain_score: 5 };
      const userId = 1;
      const videoPath = '/path/to/video.mp4';

      const mockPatient = { id: 1, user_id: userId };
      const mockCreatedVideo = {
        id: 1,
        ...createDto,
        patient_id: 1,
        video_url: videoPath,
      };

      mockPatientRepository.findOne.mockResolvedValue(mockPatient);
      mockPatientVideoRepository.create.mockReturnValue(mockCreatedVideo);
      mockPatientVideoRepository.save.mockResolvedValue(mockCreatedVideo);
      mockPatientVideoRepository.findOne.mockResolvedValue(mockCreatedVideo);

      const result = await service.create(createDto, userId, videoPath);

      expect(result).toEqual(mockCreatedVideo);
      expect(mockPatientRepository.findOne).toHaveBeenCalledWith({
        where: { user_id: userId },
      });
      expect(mockPatientVideoRepository.save).toHaveBeenCalledWith(
        mockCreatedVideo,
      );
    });

    it('should throw NotFoundException when patient profile not found', async () => {
      const createDto = { body_part: body_part_type.Knee };
      const userId = 999;
      const videoPath = '/path/to/video.mp4';

      mockPatientRepository.findOne.mockResolvedValue(null);

      await expect(
        service.create(createDto, userId, videoPath),
      ).rejects.toThrow(NotFoundException);
      await expect(
        service.create(createDto, userId, videoPath),
      ).rejects.toThrow('patient profile not found for this user');
    });

    it('should handle missing body_part gracefully', async () => {
      const createDto = { body_part: null };
      const userId = 1;
      const videoPath = '/path/to/video.mp4';

      const mockPatient = { id: 1, user_id: userId };
      const mockCreatedVideo = {
        id: 1,
        body_part: null,
        patient_id: 1,
        video_url: videoPath,
      };

      mockPatientRepository.findOne.mockResolvedValue(mockPatient);
      mockPatientVideoRepository.create.mockReturnValue(mockCreatedVideo);
      mockPatientVideoRepository.save.mockResolvedValue(mockCreatedVideo);
      mockPatientVideoRepository.findOne.mockResolvedValue(mockCreatedVideo);

      const result = await service.create(createDto as any, userId, videoPath);

      // Service allows null body_part - validation happens at controller/DTO level
      expect(result).toEqual(mockCreatedVideo);
    });
  });

  describe('findAll', () => {
    it('should return all patient videos', async () => {
      const mockVideos = [
        { id: 1, body_part: body_part_type.Knee },
        { id: 2, body_part: body_part_type.Elbow },
      ];

      mockPatientVideoRepository.find.mockResolvedValue(mockVideos);

      const result = await service.findAll();

      expect(result).toEqual(mockVideos);
      expect(mockPatientVideoRepository.find).toHaveBeenCalled();
    });
  });

  describe('findOne', () => {
    it('should return a single patient video by id', async () => {
      const mockVideo = { id: 1, body_part: body_part_type.Knee };

      mockPatientVideoRepository.findOneBy.mockResolvedValue(mockVideo);

      const result = await service.findOne(1);

      expect(result).toEqual(mockVideo);
      expect(mockPatientVideoRepository.findOneBy).toHaveBeenCalledWith({
        id: 1,
      });
    });

    it('should return null when video not found', async () => {
      mockPatientVideoRepository.findOneBy.mockResolvedValue(null);

      const result = await service.findOne(999);

      expect(result).toBeNull();
    });
  });

  describe('progressVideo', () => {
    it('should return progress data by plan_item_id', async () => {
      const planItemId = 123;
      const mockProgress = [
        { analyze_date: '2024-01-01', progress: 75 },
        { analyze_date: '2024-01-02', progress: 80 },
      ];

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

      const result = await service.progressVideo(planItemId);

      expect(result).toEqual(mockProgress);
      expect(
        mockPatientVideoRepository.createQueryBuilder,
      ).toHaveBeenCalledWith('patient_video');
    });
  });

  describe('update', () => {
    it('should update a patient video', async () => {
      const updateDto = { pain_score: 7 };
      const mockResult = { affected: 1 };

      mockPatientVideoRepository.update.mockResolvedValue(mockResult);

      const result = await service.update(1, updateDto);

      expect(result).toEqual(mockResult);
      expect(mockPatientVideoRepository.update).toHaveBeenCalledWith(
        1,
        updateDto,
      );
    });
  });

  describe('ptReview', () => {
    it('should successfully update PT review', async () => {
      const videoId = 1;
      const userId = 1;
      const ptScore = 8;
      const ptReview = 'Good progress';

      const mockPtProfile = { id: 1, user_id: userId };
      const mockVideo = { id: videoId, pt_id: 1 }; // Same PT
      const mockUpdatedVideo = {
        id: videoId,
        pt_score: ptScore,
        pt_review: ptReview,
      };

      // Setup mock chain properly
      mockPtRepository.findOne.mockResolvedValue(mockPtProfile);
      mockPatientVideoRepository.findOne
        .mockResolvedValueOnce(mockVideo) // First call in ptReview
        .mockResolvedValueOnce(mockUpdatedVideo); // Second call (return updated)
      mockPatientVideoRepository.update.mockResolvedValue({ affected: 1 });

      const result = await service.ptReview(videoId, userId, ptScore, ptReview);

      expect(result).toEqual(mockUpdatedVideo);
      expect(mockPtRepository.findOne).toHaveBeenCalledWith({
        where: { user_id: userId },
      });
      expect(mockPatientVideoRepository.update).toHaveBeenCalledWith(videoId, {
        pt_score: ptScore,
        pt_review: ptReview,
        reviewed_at: expect.any(Date),
      });
    });

    it('should throw NotFoundException when PT profile not found', async () => {
      const videoId = 1;
      const userId = 999;

      mockPtRepository.findOne.mockResolvedValue(null);

      await expect(
        service.ptReview(videoId, userId, 8, 'Good'),
      ).rejects.toThrow(NotFoundException);
      await expect(
        service.ptReview(videoId, userId, 8, 'Good'),
      ).rejects.toThrow('PT profile not found');
    });

    it('should throw NotFoundException when video not found', async () => {
      const videoId = 999;
      const userId = 1;

      const mockPtProfile = { id: 1, user_id: userId };
      mockPtRepository.findOne.mockResolvedValue(mockPtProfile);
      mockPatientVideoRepository.findOne.mockResolvedValue(null);

      await expect(
        service.ptReview(videoId, userId, 8, 'Good'),
      ).rejects.toThrow(NotFoundException);
      await expect(
        service.ptReview(videoId, userId, 8, 'Good'),
      ).rejects.toThrow('Video not found');
    });

    it('should throw ForbiddenException when PT is not assigned to this patient', async () => {
      const videoId = 1;
      const userId = 1;

      const mockPtProfile = { id: 1, user_id: userId };
      const mockVideo = { id: videoId, pt_id: 999 }; // Different PT

      mockPtRepository.findOne.mockResolvedValue(mockPtProfile);
      mockPatientVideoRepository.findOne.mockResolvedValue(mockVideo);

      await expect(
        service.ptReview(videoId, userId, 8, 'Good'),
      ).rejects.toThrow(ForbiddenException);
      await expect(
        service.ptReview(videoId, userId, 8, 'Good'),
      ).rejects.toThrow('Not your patient');
    });
  });

  describe('remove', () => {
    it('should delete a patient video', async () => {
      const mockVideo = { id: 1 };
      mockPatientVideoRepository.findOneBy.mockResolvedValue(mockVideo);
      mockPatientVideoRepository.delete.mockResolvedValue({ affected: 1 });

      const result = await service.remove(1);

      expect(result).toEqual({ affected: 1 });
      expect(mockPatientVideoRepository.delete).toHaveBeenCalledWith(1);
    });

    it('should throw NotFoundException when video not found', async () => {
      mockPatientVideoRepository.findOneBy.mockResolvedValue(null);

      await expect(service.remove(999)).rejects.toThrow(NotFoundException);
      await expect(service.remove(999)).rejects.toThrow(
        'patient video not found for this id',
      );
    });
  });
});
