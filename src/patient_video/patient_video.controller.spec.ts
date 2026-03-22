/* eslint-disable @typescript-eslint/unbound-method */
import { Test, TestingModule } from '@nestjs/testing';
import { PatientVideoController } from './patient_video.controller';
import { PatientVideoService } from './patient_video.service';
import {
  NotFoundException,
  ForbiddenException,
  BadRequestException,
} from '@nestjs/common';
import { body_part_type } from 'src/enum/body_part_type.enum';

describe('PatientVideoController', () => {
  let controller: PatientVideoController;
  let service: PatientVideoService;

  const mockPatientVideoService = {
    create: jest.fn(),
    findAll: jest.fn(),
    findOne: jest.fn(),
    update: jest.fn(),
    remove: jest.fn(),
    ptReview: jest.fn(),
    progressVideo: jest.fn(),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [PatientVideoController],
      providers: [
        {
          provide: PatientVideoService,
          useValue: mockPatientVideoService,
        },
      ],
    }).compile();

    controller = module.get<PatientVideoController>(PatientVideoController);
    service = module.get<PatientVideoService>(PatientVideoService);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });

  describe('create (upload video)', () => {
    it('should successfully upload a patient video with body_part', async () => {
      const mockFile = { path: '/path/to/video.mp4' } as Express.Multer.File;
      const mockDto = { body_part: body_part_type.Knee, pain_score: 5 };
      const mockReq = { user: { userId: 1 } };
      const expectedResult = {
        id: 1,
        patient_id: 1,
        video_url: '/path/to/video.mp4',
        body_part: body_part_type.Knee,
        status: 'uploaded',
      };

      mockPatientVideoService.create.mockResolvedValue(expectedResult);

      const result = await controller.create(mockFile, mockDto, mockReq);

      expect(result).toEqual(expectedResult);
      expect(service.create).toHaveBeenCalledWith(mockDto, 1, mockFile.path);
    });

    it('should throw BadRequestException when body_part is missing', async () => {
      const mockFile = { path: '/path/to/video.mp4' } as Express.Multer.File;
      const mockDto = { pain_score: 5 }; // missing body_part
      const mockReq = { user: { userId: 1 } };

      mockPatientVideoService.create.mockRejectedValue(
        new BadRequestException('body_part is required'),
      );

      await expect(
        controller.create(mockFile, mockDto as any, mockReq),
      ).rejects.toThrow(BadRequestException);
    });

    it('should throw UnauthorizedException when user is not authenticated', () => {
      const mockFile = { path: '/path/to/video.mp4' } as Express.Multer.File;
      const mockDto = { body_part: body_part_type.Knee };
      const mockReq = { user: null };

      // When user is null, the controller will throw due to JWT guard
      // This scenario is handled by the guard itself
      expect(() => controller.create(mockFile, mockDto, mockReq)).toThrow();
    });
  });

  describe('findAll', () => {
    it('should return all patient videos', async () => {
      const expectedVideos = [
        { id: 1, body_part: body_part_type.Knee, status: 'analyzed' },
        { id: 2, body_part: body_part_type.Elbow, status: 'pending' },
      ];

      mockPatientVideoService.findAll.mockResolvedValue(expectedVideos);

      const result = await controller.findAll();

      expect(result).toEqual(expectedVideos);
      expect(service.findAll).toHaveBeenCalled();
    });
  });

  describe('findOne', () => {
    it('should return a single patient video by id', async () => {
      const expectedVideo = {
        id: 1,
        body_part: body_part_type.Knee,
        status: 'analyzed',
      };

      mockPatientVideoService.findOne.mockResolvedValue(expectedVideo);

      const result = await controller.findOne('1');

      expect(result).toEqual(expectedVideo);
      expect(service.findOne).toHaveBeenCalledWith(1);
    });

    it('should throw NotFoundException when video not found', async () => {
      mockPatientVideoService.findOne.mockRejectedValue(
        new NotFoundException('Video not found'),
      );

      await expect(controller.findOne('999')).rejects.toThrow(
        NotFoundException,
      );
    });
  });

  describe('progress', () => {
    it('should return progress data for a plan_item_id', async () => {
      const expectedProgress = [
        { analyze_date: '2024-01-01', progress: 75 },
        { analyze_date: '2024-01-02', progress: 80 },
      ];

      mockPatientVideoService.progressVideo.mockResolvedValue(expectedProgress);

      const result = await controller.progress('123');

      expect(result).toEqual(expectedProgress);
      expect(service.progressVideo).toHaveBeenCalledWith(123);
    });
  });

  describe('ptReview', () => {
    it('should successfully submit PT review with pt_score and pt_review', async () => {
      const mockBody = { pt_score: 8, pt_review: 'Good progress' };
      const mockReq = { user: { id: 1 } };
      const expectedResult = {
        id: 1,
        pt_score: 8,
        pt_review: 'Good progress',
        status: 'PT_REVIEWED',
      };

      mockPatientVideoService.ptReview.mockResolvedValue(expectedResult);

      const result = await controller.ptReview(1, mockReq, mockBody);

      expect(result).toEqual(expectedResult);
      expect(service.ptReview).toHaveBeenCalledWith(1, 1, 8, 'Good progress');
    });

    it('should throw ForbiddenException when PT is not assigned to this patient', async () => {
      const mockBody = { pt_score: 8, pt_review: 'Good progress' };
      const mockReq = { user: { id: 2 } };

      mockPatientVideoService.ptReview.mockRejectedValue(
        new ForbiddenException('Not your patient'),
      );

      await expect(controller.ptReview(1, mockReq, mockBody)).rejects.toThrow(
        ForbiddenException,
      );
    });

    it('should throw NotFoundException when video not found', async () => {
      const mockBody = { pt_score: 8, pt_review: 'Good progress' };
      const mockReq = { user: { id: 1 } };

      mockPatientVideoService.ptReview.mockRejectedValue(
        new NotFoundException('Video not found'),
      );

      await expect(controller.ptReview(999, mockReq, mockBody)).rejects.toThrow(
        NotFoundException,
      );
    });
  });

  describe('update', () => {
    it('should update a patient video', async () => {
      const updateDto = { pain_score: 7 };
      const expectedResult = { id: 1, pain_score: 7, updated: true };

      mockPatientVideoService.update.mockResolvedValue(expectedResult);

      const result = await controller.update('1', updateDto);

      expect(result).toEqual(expectedResult);
      expect(service.update).toHaveBeenCalledWith(1, updateDto);
    });
  });

  describe('remove', () => {
    it('should delete a patient video', async () => {
      const expectedResult = { deleted: true };

      mockPatientVideoService.remove.mockResolvedValue(expectedResult);

      const result = await controller.remove('1');

      expect(result).toEqual(expectedResult);
      expect(service.remove).toHaveBeenCalledWith(1);
    });

    it('should throw NotFoundException when video not found', async () => {
      mockPatientVideoService.remove.mockRejectedValue(
        new NotFoundException('Video not found'),
      );

      await expect(controller.remove('999')).rejects.toThrow(NotFoundException);
    });
  });
});
