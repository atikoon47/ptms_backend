/* eslint-disable @typescript-eslint/unbound-method */
import {
  BadRequestException,
  ForbiddenException,
  NotFoundException,
} from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { RoleEnum } from 'src/users/enums/role.enum';
import { body_part_type } from 'src/enum/body_part_type.enum';
import { PatientVideoController } from './patient_video.controller';
import { PatientVideoService } from './patient_video.service';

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
    reanalyze: jest.fn(),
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

  describe('create', () => {
    it('builds the stored file path and forwards user context', async () => {
      const cwdSpy = jest.spyOn(process, 'cwd').mockReturnValue('C:/mock');
      const mockFile = {
        filename: 'video.mp4',
        originalname: 'source.mp4',
      } as Express.Multer.File;
      const mockDto = { body_part: body_part_type.Knee, pain_score: 5 };
      const mockReq = { user: { userId: 1, role: RoleEnum.Patient } };
      const expectedResult = {
        id: 1,
        patient_id: 1,
        body_part: body_part_type.Knee,
      };

      mockPatientVideoService.create.mockResolvedValue(expectedResult);

      const result = await controller.create(mockFile, mockDto, mockReq);

      expect(result).toEqual(expectedResult);
      expect(service.create).toHaveBeenCalledWith(
        mockDto,
        1,
        'C:\\mock\\patient_uploads\\patient_video\\video.mp4',
        RoleEnum.Patient,
      );

      cwdSpy.mockRestore();
    });

    it('throws when file is missing', async () => {
      const mockDto = { body_part: body_part_type.Knee };
      const mockReq = { user: { userId: 1, role: RoleEnum.Patient } };

      expect(() =>
        controller.create(undefined as never, mockDto, mockReq),
      ).toThrow(new BadRequestException('file is required'));
    });
  });

  describe('findAll', () => {
    it('passes query dto and auth context to service', async () => {
      const expectedVideos = [{ id: 1 }, { id: 2 }];
      const query = { patient_id: 1 };
      const mockReq = { user: { userId: 1, role: RoleEnum.Patient } };

      mockPatientVideoService.findAll.mockResolvedValue(expectedVideos);

      const result = await controller.findAll(query, mockReq);

      expect(result).toEqual(expectedVideos);
      expect(service.findAll).toHaveBeenCalledWith(query, 1, RoleEnum.Patient);
    });
  });

  describe('findOne', () => {
    it('passes id and auth context to service', async () => {
      const expectedVideo = { id: 1 };
      const mockReq = { user: { userId: 1, role: RoleEnum.Patient } };

      mockPatientVideoService.findOne.mockResolvedValue(expectedVideo);

      const result = await controller.findOne(1, mockReq);

      expect(result).toEqual(expectedVideo);
      expect(service.findOne).toHaveBeenCalledWith(1, 1, RoleEnum.Patient);
    });

    it('propagates not found errors', async () => {
      const mockReq = { user: { userId: 1, role: RoleEnum.Patient } };
      mockPatientVideoService.findOne.mockRejectedValue(
        new NotFoundException('Video not found'),
      );

      await expect(controller.findOne(999, mockReq)).rejects.toThrow(
        NotFoundException,
      );
    });
  });

  describe('progress', () => {
    it('passes plan item id and auth context to service', async () => {
      const expectedProgress = [{ analyze_date: '2024-01-01', progress: 75 }];
      const mockReq = { user: { userId: 1, role: RoleEnum.Patient } };

      mockPatientVideoService.progressVideo.mockResolvedValue(expectedProgress);

      const result = await controller.progress(123, mockReq);

      expect(result).toEqual(expectedProgress);
      expect(service.progressVideo).toHaveBeenCalledWith(
        123,
        1,
        RoleEnum.Patient,
      );
    });
  });

  describe('ptReview', () => {
    it('passes PT review payload to service', async () => {
      const mockBody = { pt_score: 8, pt_review: 'Good progress' };
      const mockReq = { user: { userId: 1, role: RoleEnum.PT } };
      const expectedResult = {
        id: 1,
        pt_score: 8,
        pt_review: 'Good progress',
      };

      mockPatientVideoService.ptReview.mockResolvedValue(expectedResult);

      const result = await controller.ptReview(1, mockReq, mockBody);

      expect(result).toEqual(expectedResult);
      expect(service.ptReview).toHaveBeenCalledWith(
        1,
        1,
        8,
        'Good progress',
      );
    });

    it('normalizes missing review text to an empty string', async () => {
      const mockReq = { user: { userId: 1, role: RoleEnum.PT } };
      mockPatientVideoService.ptReview.mockResolvedValue({ id: 1 });

      await controller.ptReview(1, mockReq, { pt_score: 8 });

      expect(service.ptReview).toHaveBeenCalledWith(1, 1, 8, '');
    });

    it('propagates forbidden errors', async () => {
      const mockReq = { user: { userId: 2, role: RoleEnum.PT } };

      mockPatientVideoService.ptReview.mockRejectedValue(
        new ForbiddenException('Not your patient'),
      );

      await expect(
        controller.ptReview(1, mockReq, { pt_score: 8, pt_review: 'Good' }),
      ).rejects.toThrow(ForbiddenException);
    });
  });

  describe('reanalyze', () => {
    it('passes id and auth context to service', async () => {
      const mockReq = { user: { userId: 1, role: RoleEnum.PT } };
      const expectedResult = { id: 1, ai_score: 90 };

      mockPatientVideoService.reanalyze.mockResolvedValue(expectedResult);

      const result = await controller.reanalyze(1, mockReq);

      expect(result).toEqual(expectedResult);
      expect(service.reanalyze).toHaveBeenCalledWith(1, 1, RoleEnum.PT);
    });
  });

  describe('update', () => {
    it('passes update dto and auth context to service', async () => {
      const updateDto = { pain_score: 7 };
      const mockReq = { user: { userId: 1, role: RoleEnum.Patient } };
      const expectedResult = { affected: 1 };

      mockPatientVideoService.update.mockResolvedValue(expectedResult);

      const result = await controller.update(1, updateDto, mockReq);

      expect(result).toEqual(expectedResult);
      expect(service.update).toHaveBeenCalledWith(
        1,
        updateDto,
        1,
        RoleEnum.Patient,
      );
    });
  });

  describe('remove', () => {
    it('passes auth context to service', async () => {
      const mockReq = { user: { userId: 1, role: RoleEnum.Patient } };
      const expectedResult = { affected: 1 };

      mockPatientVideoService.remove.mockResolvedValue(expectedResult);

      const result = await controller.remove(1, mockReq);

      expect(result).toEqual(expectedResult);
      expect(service.remove).toHaveBeenCalledWith(1, 1, RoleEnum.Patient);
    });

    it('propagates not found errors', async () => {
      const mockReq = { user: { userId: 1, role: RoleEnum.Patient } };
      mockPatientVideoService.remove.mockRejectedValue(
        new NotFoundException('Video not found'),
      );

      await expect(controller.remove(999, mockReq)).rejects.toThrow(
        NotFoundException,
      );
    });
  });
});
