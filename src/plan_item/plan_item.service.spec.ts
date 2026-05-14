import { Test, TestingModule } from '@nestjs/testing';
import { PlanItemService } from './plan_item.service';
import { getRepositoryToken } from '@nestjs/typeorm';
import { PlanItem } from './entities/plan_item.entity';
import { PtVideo } from 'src/pt_video/entities/pt_video.entity';
import { planing } from 'src/planing/entities/planing.entity';
import { NotFoundException } from '@nestjs/common';
import { body_part_type } from 'src/enum/body_part_type.enum';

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

    it('should create a plan item successfully', async () => {
      const mockPlan = { id: 42 };
      const mockPtVideo = { id: 1 };
      const mockCreated = { id: 1, ...createDto, planing_id: 42 };

      mockPlaningRepository.findOne.mockResolvedValue(mockPlan);
      mockPtVideoRepository.findOne.mockResolvedValue(mockPtVideo);
      mockPlanItemRepository.create.mockReturnValue(mockCreated);
      mockPlanItemRepository.save.mockResolvedValue(mockCreated);
      mockPlanItemRepository.findOne.mockResolvedValue({
        ...mockCreated,
        pt_video: mockPtVideo,
      });

      const result = await service.create(42, createDto);

      expect(result).toHaveProperty('pt_video');
      expect(mockPlanItemRepository.save).toHaveBeenCalled();
    });

    it('should throw NotFoundException when planing not found', async () => {
      mockPlaningRepository.findOne.mockResolvedValue(null);

      await expect(service.create(999, createDto)).rejects.toThrow(
        NotFoundException,
      );
    });

    it('should throw NotFoundException when pt_video not found', async () => {
      mockPlaningRepository.findOne.mockResolvedValue({ id: 42 });
      mockPtVideoRepository.findOne.mockResolvedValue(null);

      await expect(service.create(42, createDto)).rejects.toThrow(
        NotFoundException,
      );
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
          where: { planing_id: 42 },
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
    it('should return a plan item by id', async () => {
      const mockItem = { id: 1, planing_id: 42 };
      mockPlanItemRepository.findOne.mockResolvedValue(mockItem);

      const result = await service.findOne(1);

      expect(result).toEqual(mockItem);
    });

    it('should throw NotFoundException when item not found', async () => {
      mockPlanItemRepository.findOne.mockResolvedValue(null);

      await expect(service.findOne(999)).rejects.toThrow(NotFoundException);
    });
  });

  // ===== UPDATE =====
  describe('update', () => {
    it('should update a plan item successfully', async () => {
      const mockItem = { id: 1, pt_video_id: 1, planing_id: 42 };
      const updateDto = { reps: 15, sets: 5 };

      mockPlanItemRepository.findOne
        .mockResolvedValueOnce(mockItem)     // existence check
        .mockResolvedValueOnce({ ...mockItem, ...updateDto }); // return updated
      mockPlanItemRepository.update.mockResolvedValue({ affected: 1 });

      const result = await service.update(1, updateDto as any);

      expect(mockPlanItemRepository.update).toHaveBeenCalledWith(1, updateDto);
    });

    it('should throw NotFoundException when item not found', async () => {
      mockPlanItemRepository.findOne.mockResolvedValue(null);

      await expect(
        service.update(999, { reps: 15 } as any),
      ).rejects.toThrow(NotFoundException);
    });

    it('should validate new pt_video_id when changed', async () => {
      const mockItem = { id: 1, pt_video_id: 1 };
      mockPlanItemRepository.findOne.mockResolvedValue(mockItem);
      mockPtVideoRepository.findOne.mockResolvedValue(null); // video ไม่มี

      await expect(
        service.update(1, { pt_video_id: 999 } as any),
      ).rejects.toThrow(NotFoundException);
    });
  });

  // ===== REMOVE =====
  describe('remove', () => {
    it('should delete a plan item successfully', async () => {
      const mockItem = { id: 1 };
      mockPlanItemRepository.findOne.mockResolvedValue(mockItem);
      mockPlanItemRepository.delete.mockResolvedValue({ affected: 1 });

      const result = await service.remove(1);

      expect(result).toEqual({ affected: 1 });
    });

    it('should throw NotFoundException when item not found', async () => {
      mockPlanItemRepository.findOne.mockResolvedValue(null);

      await expect(service.remove(999)).rejects.toThrow(NotFoundException);
    });
  });
});
