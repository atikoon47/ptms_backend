import { Test, TestingModule } from '@nestjs/testing';
import { PlaningService } from './planing.service';
import { getRepositoryToken } from '@nestjs/typeorm';
import { planing } from './entities/planing.entity';
import { pt } from 'src/pt/entities/pt.entity';
import { PlanItem } from 'src/plan_item/entities/plan_item.entity';
import { patient } from 'src/patient/entities/patient.entity';
import { PtVideo } from 'src/pt_video/entities/pt_video.entity';
import { PatientVideo } from 'src/patient_video/entities/patient_video.entity';
import {
  NotFoundException,
  ForbiddenException,
  BadRequestException,
} from '@nestjs/common';
import { DataSource } from 'typeorm';
import { RoleEnum } from 'src/users/enums/role.enum';

describe('PlaningService', () => {
  let service: PlaningService;

  const mockPlaningRepository = {
    find: jest.fn(),
    findOne: jest.fn(),
    findAndCount: jest.fn(),
    update: jest.fn(),
    delete: jest.fn(),
  };

  const mockPtRepository = {
    findOne: jest.fn(),
  };

  const mockPlanItemRepository = {
    findOne: jest.fn(),
  };

  const mockPatientRepository = {
    findOne: jest.fn(),
  };

  const mockPtVideoRepository = {
    findOne: jest.fn(),
  };

  const mockPatientVideoRepository = {
    count: jest.fn(),
  };

  // Mock queryRunner สำหรับ transaction
  const mockQueryRunner = {
    connect: jest.fn(),
    startTransaction: jest.fn(),
    commitTransaction: jest.fn(),
    rollbackTransaction: jest.fn(),
    release: jest.fn(),
    manager: {
      save: jest.fn(),
    },
  };

  const mockDataSource = {
    createQueryRunner: jest.fn().mockReturnValue(mockQueryRunner),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        PlaningService,
        {
          provide: getRepositoryToken(planing),
          useValue: mockPlaningRepository,
        },
        {
          provide: getRepositoryToken(pt),
          useValue: mockPtRepository,
        },
        {
          provide: getRepositoryToken(PlanItem),
          useValue: mockPlanItemRepository,
        },
        {
          provide: getRepositoryToken(patient),
          useValue: mockPatientRepository,
        },
        {
          provide: getRepositoryToken(PtVideo),
          useValue: mockPtVideoRepository,
        },
        {
          provide: getRepositoryToken(PatientVideo),
          useValue: mockPatientVideoRepository,
        },
        {
          provide: DataSource,
          useValue: mockDataSource,
        },
      ],
    }).compile();

    service = module.get<PlaningService>(PlaningService);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  // ===== CREATE =====
  describe('create', () => {
    const mockPtProfile = { id: 1, user_id: 10 };
    const futureDate = new Date();
    futureDate.setMonth(futureDate.getMonth() + 1);

    const baseDto = {
      patient_id: 5,
      plan_name: 'ฟื้นฟูเข่าซ้าย',
      end_date: futureDate.toISOString(),
      objective: 'ให้ผู้ป่วยเดินได้ปกติ',
      plan_items: [
        { pt_video_id: 1, body_part: 'Knee' as any, reps: 10, sets: 3 },
      ],
    };

    it('should create plan with plan_items inside transaction', async () => {
      const mockPatient = { id: 5 };
      const mockPtVideo = { id: 1, pt_id: 1 };
      const mockSavedPlan = { id: 42, ...baseDto, pt_id: 1, status: 'ACTIVE' };

      mockPtRepository.findOne.mockResolvedValue(mockPtProfile);
      mockPatientRepository.findOne.mockResolvedValue(mockPatient);
      mockPtVideoRepository.findOne.mockResolvedValue(mockPtVideo);
      mockQueryRunner.manager.save
        .mockResolvedValueOnce(mockSavedPlan)    // save plan
        .mockResolvedValueOnce([{}]);             // save plan_items
      mockPlaningRepository.findOne.mockResolvedValue({
        ...mockSavedPlan,
        plan_items: [{ id: 1 }],
        pt: mockPtProfile,
        patient: mockPatient,
      });

      const result = await service.create(baseDto as any, 10);

      // Transaction ถูกเรียกใช้
      expect(mockQueryRunner.connect).toHaveBeenCalled();
      expect(mockQueryRunner.startTransaction).toHaveBeenCalled();
      expect(mockQueryRunner.commitTransaction).toHaveBeenCalled();
      expect(mockQueryRunner.release).toHaveBeenCalled();
      // Return ข้อมูลครบ
      expect(result).toHaveProperty('plan_items');
      expect(result).toHaveProperty('pt');
      expect(result).toHaveProperty('patient');
    });

    it('should throw NotFoundException when patient not found', async () => {
      mockPtRepository.findOne.mockResolvedValue(mockPtProfile);
      mockPatientRepository.findOne.mockResolvedValue(null);

      await expect(service.create(baseDto as any, 10)).rejects.toThrow(
        NotFoundException,
      );
    });

    it('should throw BadRequestException when end_date is in the past', async () => {
      const pastDate = new Date('2020-01-01').toISOString();
      const dtoPast = { ...baseDto, end_date: pastDate, plan_items: [] };

      mockPtRepository.findOne.mockResolvedValue(mockPtProfile);
      mockPatientRepository.findOne.mockResolvedValue({ id: 5 });

      await expect(service.create(dtoPast as any, 10)).rejects.toThrow(
        BadRequestException,
      );
    });

    it('should throw NotFoundException when pt_video not found', async () => {
      mockPtRepository.findOne.mockResolvedValue(mockPtProfile);
      mockPatientRepository.findOne.mockResolvedValue({ id: 5 });
      mockPtVideoRepository.findOne.mockResolvedValue(null);

      await expect(service.create(baseDto as any, 10)).rejects.toThrow(
        NotFoundException,
      );
    });

    it('should allow PT to use pt_video uploaded by another PT (shared library)', async () => {
      const otherPtVideo = { id: 1, pt_id: 999 }; // video ของ PT คนอื่น
      const mockSavedPlan = { id: 42, pt_id: 1, status: 'ACTIVE' };

      mockPtRepository.findOne.mockResolvedValue(mockPtProfile);
      mockPatientRepository.findOne.mockResolvedValue({ id: 5 });
      mockPtVideoRepository.findOne.mockResolvedValue(otherPtVideo);
      mockQueryRunner.manager.save
        .mockResolvedValueOnce(mockSavedPlan)
        .mockResolvedValueOnce([{}]);
      mockPlaningRepository.findOne.mockResolvedValue({
        ...mockSavedPlan,
        plan_items: [{ id: 1 }],
      });

      // ต้องไม่ throw ForbiddenException — pt_video เป็นคลังกลาง
      const result = await service.create(baseDto as any, 10);
      expect(result).toBeDefined();
      expect(mockQueryRunner.commitTransaction).toHaveBeenCalled();
    });

    it('should rollback transaction when save fails', async () => {
      mockPtRepository.findOne.mockResolvedValue(mockPtProfile);
      mockPatientRepository.findOne.mockResolvedValue({ id: 5 });
      mockPtVideoRepository.findOne.mockResolvedValue({ id: 1, pt_id: 1 });
      mockQueryRunner.manager.save.mockRejectedValue(new Error('DB Error'));

      await expect(service.create(baseDto as any, 10)).rejects.toThrow('DB Error');
      expect(mockQueryRunner.rollbackTransaction).toHaveBeenCalled();
      expect(mockQueryRunner.release).toHaveBeenCalled();
    });
  });

  // ===== FIND ALL =====
  describe('findAll', () => {
    it('should return paginated plans for PT/Admin', async () => {
      const mockPlans = [{ id: 1 }, { id: 2 }];
      mockPlaningRepository.findAndCount.mockResolvedValue([mockPlans, 2]);

      const result = await service.findAll(10, RoleEnum.PT, 1, 20);

      expect(result).toEqual({ data: mockPlans, total: 2, page: 1, limit: 20 });
    });

    it('should return only own plans for Patient', async () => {
      const mockPatientProfile = { id: 5, user_id: 20 };
      mockPatientRepository.findOne.mockResolvedValue(mockPatientProfile);
      mockPlaningRepository.findAndCount.mockResolvedValue([[{ id: 1, patient_id: 5 }], 1]);

      const result = await service.findAll(20, RoleEnum.Patient, 1, 20);

      expect(mockPlaningRepository.findAndCount).toHaveBeenCalledWith(
        expect.objectContaining({
          where: { patient_id: 5 },
          take: 20,
          skip: 0,
        }),
      );
      expect(result.data).toHaveLength(1);
      expect(result.total).toBe(1);
    });

    it('should return empty result when patient profile not found', async () => {
      mockPatientRepository.findOne.mockResolvedValue(null);

      const result = await service.findAll(999, RoleEnum.Patient, 1, 20);

      expect(result).toEqual({ data: [], total: 0, page: 1, limit: 20 });
    });
  });

  // ===== FIND ONE =====
  describe('findOne', () => {
    it('should return a plan by id', async () => {
      const mockPlan = { id: 1, patient_id: 5 };
      mockPlaningRepository.findOne.mockResolvedValue(mockPlan);

      const result = await service.findOne(1, 10, RoleEnum.PT);

      expect(result).toEqual(mockPlan);
    });

    it('should throw NotFoundException when plan not found', async () => {
      mockPlaningRepository.findOne.mockResolvedValue(null);

      await expect(service.findOne(999, 10, RoleEnum.PT)).rejects.toThrow(
        NotFoundException,
      );
    });

    it('should throw ForbiddenException when Patient tries to view another patients plan', async () => {
      const mockPlan = { id: 1, patient_id: 5 };
      mockPlaningRepository.findOne.mockResolvedValue(mockPlan);
      mockPatientRepository.findOne.mockResolvedValue({ id: 99, user_id: 20 });

      await expect(
        service.findOne(1, 20, RoleEnum.Patient),
      ).rejects.toThrow(ForbiddenException);
    });
  });

  // ===== UPDATE =====
  describe('update', () => {
    it('should update plan when PT is owner', async () => {
      const mockPlan = { id: 1, pt_id: 1 };
      const mockPtProfile = { id: 1, user_id: 10 };
      mockPlaningRepository.findOne
        .mockResolvedValueOnce(mockPlan)    // first call: existence check
        .mockResolvedValueOnce(mockPlan);   // second call: return updated
      mockPtRepository.findOne.mockResolvedValue(mockPtProfile);
      mockPlaningRepository.update.mockResolvedValue({ affected: 1 });

      const result = await service.update(
        1,
        { plan_name: 'ชื่อใหม่' } as any,
        10,
      );

      expect(mockPlaningRepository.update).toHaveBeenCalled();
    });

    it('should throw NotFoundException when plan not found', async () => {
      mockPlaningRepository.findOne.mockResolvedValue(null);

      await expect(
        service.update(999, { plan_name: 'x' } as any, 10),
      ).rejects.toThrow(NotFoundException);
    });

    it('should throw ForbiddenException when PT is not owner', async () => {
      const mockPlan = { id: 1, pt_id: 999 }; // เจ้าของเป็น PT คนอื่น
      const mockPtProfile = { id: 1, user_id: 10 };
      mockPlaningRepository.findOne.mockResolvedValue(mockPlan);
      mockPtRepository.findOne.mockResolvedValue(mockPtProfile);

      await expect(
        service.update(1, { plan_name: 'x' } as any, 10),
      ).rejects.toThrow(ForbiddenException);
    });
  });

  // ===== REMOVE =====
  describe('remove', () => {
    it('should delete plan when PT is owner and no dependent videos', async () => {
      const mockPlan = { id: 1, pt_id: 1 };
      const mockPtProfile = { id: 1, user_id: 10 };
      mockPlaningRepository.findOne.mockResolvedValue(mockPlan);
      mockPtRepository.findOne.mockResolvedValue(mockPtProfile);
      mockPatientVideoRepository.count.mockResolvedValue(0);
      mockPlaningRepository.delete.mockResolvedValue({ affected: 1 });

      const result = await service.remove(1, 10);

      expect(result).toEqual({ affected: 1 });
    });

    it('should throw NotFoundException when plan not found', async () => {
      mockPlaningRepository.findOne.mockResolvedValue(null);

      await expect(service.remove(999, 10)).rejects.toThrow(NotFoundException);
    });

    it('should throw ForbiddenException when PT is not owner', async () => {
      const mockPlan = { id: 1, pt_id: 999 };
      const mockPtProfile = { id: 1, user_id: 10 };
      mockPlaningRepository.findOne.mockResolvedValue(mockPlan);
      mockPtRepository.findOne.mockResolvedValue(mockPtProfile);

      await expect(service.remove(1, 10)).rejects.toThrow(ForbiddenException);
    });

    it('should throw BadRequestException when plan has dependent patient videos', async () => {
      const mockPlan = { id: 1, pt_id: 1 };
      const mockPtProfile = { id: 1, user_id: 10 };
      mockPlaningRepository.findOne.mockResolvedValue(mockPlan);
      mockPtRepository.findOne.mockResolvedValue(mockPtProfile);
      mockPatientVideoRepository.count.mockResolvedValue(3); // มี 3 video ผูกอยู่

      await expect(service.remove(1, 10)).rejects.toThrow(
        BadRequestException,
      );
    });
  });
});
