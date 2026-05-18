import { Test, TestingModule } from '@nestjs/testing';
import { PlanItemService } from './plan_item.service';
import { getRepositoryToken } from '@nestjs/typeorm';
import { PlanItem } from './entities/plan_item.entity';
import { PtVideo } from 'src/pt_video/entities/pt_video.entity';
import { planing } from 'src/planing/entities/planing.entity';
import { pt } from 'src/pt/entities/pt.entity';
import { NotFoundException, ForbiddenException } from '@nestjs/common';
import { body_part_type } from 'src/enum/body_part_type.enum';
import { RoleEnum } from 'src/users/enums/role.enum';

describe('PlanItemService', () => {
  let service: PlanItemService;

  const mockPlanItemRepository = {
    create: jest.fn(),
    save: jest.fn(),
    find: jest.fn(),
    findOne: jest.fn(),
    update: jest.fn(),
    delete: jest.fn(),
  };

  const mockPtVideoRepository = {
    findOne: jest.fn(),
  };

  const mockPlaningRepository = {
    findOne: jest.fn(),
  };

  const mockPtRepository = {
    findOne: jest.fn(),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        PlanItemService,
        {
          provide: getRepositoryToken(PlanItem),
          useValue: mockPlanItemRepository,
        },
        {
          provide: getRepositoryToken(PtVideo),
          useValue: mockPtVideoRepository,
        },
        {
          provide: getRepositoryToken(planing),
          useValue: mockPlaningRepository,
        },
        {
          provide: getRepositoryToken(pt),
          useValue: mockPtRepository,
        },
      ],
    }).compile();

    service = module.get<PlanItemService>(PlanItemService);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  // ===== CREATE =====
  describe('create', () => {
    const createDto = {
      pt_video_id: 1,
      body_part: body_part_type.Knee,
      reps: 10,
      sets: 3,
    };

    it('should create item when PT owns the plan', async () => {
      const mockPlan = { id: 42, pt_id: 1 };
      const mockPtProfile = { id: 1, user_id: 10 };
      const mockPtVideo = { id: 1 };
      const mockCreated = { id: 1, ...createDto, planing_id: 42 };

      mockPlaningRepository.findOne.mockResolvedValue(mockPlan);
      mockPtRepository.findOne.mockResolvedValue(mockPtProfile);
      mockPtVideoRepository.findOne.mockResolvedValue(mockPtVideo);
      mockPlanItemRepository.create.mockReturnValue(mockCreated);
      mockPlanItemRepository.save.mockResolvedValue(mockCreated);
      mockPlanItemRepository.findOne.mockResolvedValue({
        ...mockCreated,
        pt_video: mockPtVideo,
      });

      const result = await service.create(42, createDto, 10, RoleEnum.PT);

      expect(result).toHaveProperty('pt_video');
    });

    it('should throw NotFoundException when plan not found', async () => {
      mockPlaningRepository.findOne.mockResolvedValue(null);

      await expect(
        service.create(999, createDto, 10, RoleEnum.PT),
      ).rejects.toThrow(NotFoundException);
    });

    it('should throw ForbiddenException when PT does not own the plan', async () => {
      const mockPlan = { id: 42, pt_id: 999 }; // different PT
      const mockPtProfile = { id: 1, user_id: 10 };

      mockPlaningRepository.findOne.mockResolvedValue(mockPlan);
      mockPtRepository.findOne.mockResolvedValue(mockPtProfile);

      await expect(
        service.create(42, createDto, 10, RoleEnum.PT),
      ).rejects.toThrow(ForbiddenException);
    });

    it('should allow Admin to create item in any plan', async () => {
      const mockPlan = { id: 42, pt_id: 999 }; // not Admin's plan
      const mockPtVideo = { id: 1 };
      const mockCreated = { id: 1, ...createDto, planing_id: 42 };

      mockPlaningRepository.findOne.mockResolvedValue(mockPlan);
      // Admin skips PT check
      mockPtVideoRepository.findOne.mockResolvedValue(mockPtVideo);
      mockPlanItemRepository.create.mockReturnValue(mockCreated);
      mockPlanItemRepository.save.mockResolvedValue(mockCreated);
      mockPlanItemRepository.findOne.mockResolvedValue(mockCreated);

      const result = await service.create(42, createDto, 10, RoleEnum.Admin);

      expect(result).toBeDefined();
    });

    it('should throw NotFoundException when pt_video not found', async () => {
      const mockPlan = { id: 42, pt_id: 1 };
      const mockPtProfile = { id: 1, user_id: 10 };
      mockPlaningRepository.findOne.mockResolvedValue(mockPlan);
      mockPtRepository.findOne.mockResolvedValue(mockPtProfile);
      mockPtVideoRepository.findOne.mockResolvedValue(null);

      await expect(
        service.create(42, createDto, 10, RoleEnum.PT),
      ).rejects.toThrow(NotFoundException);
    });
  });

  // ===== FIND ALL =====
  describe('findAll', () => {
    it('should return plan items for a given planingId', async () => {
      const mockItems = [
        { id: 1, planing_id: 42 },
        { id: 2, planing_id: 42 },
      ];
      mockPlanItemRepository.find.mockResolvedValue(mockItems);

      const result = await service.findAll(42);

      expect(result).toEqual(mockItems);
      expect(mockPlanItemRepository.find).toHaveBeenCalledWith(
        expect.objectContaining({
          order: { id: 'ASC' },
        }),
      );
    });

    it('should return empty array when no items found', async () => {
      mockPlanItemRepository.find.mockResolvedValue([]);

      const result = await service.findAll(999);

      expect(result).toEqual([]);
    });
  });

  // ===== FIND ONE =====
  describe('findOne', () => {
    it('should return item when it belongs to the specified plan', async () => {
      const mockItem = { id: 1, planing_id: 42 };
      mockPlanItemRepository.findOne.mockResolvedValue(mockItem);

      const result = await service.findOne(1, 42);

      expect(result).toEqual(mockItem);
    });

    it('should throw NotFoundException when item not found', async () => {
      mockPlanItemRepository.findOne.mockResolvedValue(null);

      await expect(service.findOne(999, 42)).rejects.toThrow(
        NotFoundException,
      );
    });

    it('should throw NotFoundException when item does not belong to plan', async () => {
      const mockItem = { id: 1, planing_id: 50 }; // belongs to plan 50, not 42
      mockPlanItemRepository.findOne.mockResolvedValue(mockItem);

      await expect(service.findOne(1, 42)).rejects.toThrow(NotFoundException);
    });
  });

  // ===== UPDATE =====
  describe('update', () => {
    it('should update when PT owns the plan', async () => {
      const mockItem = { id: 1, pt_video_id: 1, planing_id: 42 };
      const mockPlan = { id: 42, pt_id: 1 };
      const mockPtProfile = { id: 1, user_id: 10 };
      const updateDto = { reps: 15, sets: 5 };

      mockPlanItemRepository.findOne
        .mockResolvedValueOnce(mockItem) // existence check
        .mockResolvedValueOnce({ ...mockItem, ...updateDto }); // return updated
      mockPlaningRepository.findOne.mockResolvedValue(mockPlan);
      mockPtRepository.findOne.mockResolvedValue(mockPtProfile);
      mockPlanItemRepository.update.mockResolvedValue({ affected: 1 });

      await service.update(1, 42, updateDto as any, 10, RoleEnum.PT);

      expect(mockPlanItemRepository.update).toHaveBeenCalledWith(1, updateDto);
    });

    it('should throw NotFoundException when item not found', async () => {
      mockPlanItemRepository.findOne.mockResolvedValue(null);

      await expect(
        service.update(999, 42, { reps: 15 } as any, 10, RoleEnum.PT),
      ).rejects.toThrow(NotFoundException);
    });

    it('should throw NotFoundException when item not under the specified plan', async () => {
      const mockItem = { id: 1, planing_id: 50 }; // wrong plan
      mockPlanItemRepository.findOne.mockResolvedValue(mockItem);

      await expect(
        service.update(1, 42, { reps: 15 } as any, 10, RoleEnum.PT),
      ).rejects.toThrow(NotFoundException);
    });

    it('should throw ForbiddenException when PT does not own the plan', async () => {
      const mockItem = { id: 1, planing_id: 42 };
      const mockPlan = { id: 42, pt_id: 999 }; // different PT
      const mockPtProfile = { id: 1, user_id: 10 };

      mockPlanItemRepository.findOne.mockResolvedValue(mockItem);
      mockPlaningRepository.findOne.mockResolvedValue(mockPlan);
      mockPtRepository.findOne.mockResolvedValue(mockPtProfile);

      await expect(
        service.update(1, 42, { reps: 15 } as any, 10, RoleEnum.PT),
      ).rejects.toThrow(ForbiddenException);
    });

    it('should validate new pt_video_id when changed', async () => {
      const mockItem = { id: 1, pt_video_id: 1, planing_id: 42 };
      const mockPlan = { id: 42, pt_id: 1 };
      const mockPtProfile = { id: 1, user_id: 10 };

      mockPlanItemRepository.findOne.mockResolvedValue(mockItem);
      mockPlaningRepository.findOne.mockResolvedValue(mockPlan);
      mockPtRepository.findOne.mockResolvedValue(mockPtProfile);
      mockPtVideoRepository.findOne.mockResolvedValue(null); // video not found

      await expect(
        service.update(
          1,
          42,
          { pt_video_id: 999 } as any,
          10,
          RoleEnum.PT,
        ),
      ).rejects.toThrow(NotFoundException);
    });
  });

  // ===== REMOVE =====
  describe('remove', () => {
    it('should delete when PT owns the plan', async () => {
      const mockItem = { id: 1, planing_id: 42 };
      const mockPlan = { id: 42, pt_id: 1 };
      const mockPtProfile = { id: 1, user_id: 10 };

      mockPlanItemRepository.findOne.mockResolvedValue(mockItem);
      mockPlaningRepository.findOne.mockResolvedValue(mockPlan);
      mockPtRepository.findOne.mockResolvedValue(mockPtProfile);
      mockPlanItemRepository.delete.mockResolvedValue({ affected: 1 });

      const result = await service.remove(1, 42, 10, RoleEnum.PT);

      expect(result).toEqual({ affected: 1 });
    });

    it('should throw NotFoundException when item not found', async () => {
      mockPlanItemRepository.findOne.mockResolvedValue(null);

      await expect(
        service.remove(999, 42, 10, RoleEnum.PT),
      ).rejects.toThrow(NotFoundException);
    });

    it('should throw NotFoundException when item not under the specified plan', async () => {
      const mockItem = { id: 1, planing_id: 50 };
      mockPlanItemRepository.findOne.mockResolvedValue(mockItem);

      await expect(
        service.remove(1, 42, 10, RoleEnum.PT),
      ).rejects.toThrow(NotFoundException);
    });

    it('should throw ForbiddenException when PT does not own the plan', async () => {
      const mockItem = { id: 1, planing_id: 42 };
      const mockPlan = { id: 42, pt_id: 999 };
      const mockPtProfile = { id: 1, user_id: 10 };

      mockPlanItemRepository.findOne.mockResolvedValue(mockItem);
      mockPlaningRepository.findOne.mockResolvedValue(mockPlan);
      mockPtRepository.findOne.mockResolvedValue(mockPtProfile);

      await expect(
        service.remove(1, 42, 10, RoleEnum.PT),
      ).rejects.toThrow(ForbiddenException);
    });
  });
});
