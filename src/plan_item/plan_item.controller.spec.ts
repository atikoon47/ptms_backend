import { Test, TestingModule } from '@nestjs/testing';
import { PlanItemController } from './plan_item.controller';
import { PlanItemService } from './plan_item.service';

describe('PlanItemController', () => {
  let controller: PlanItemController;

  const mockPlanItemService = {
    create: jest.fn(),
    findAll: jest.fn(),
    findOne: jest.fn(),
    update: jest.fn(),
    remove: jest.fn(),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [PlanItemController],
      providers: [
        {
          provide: PlanItemService,
          useValue: mockPlanItemService,
        },
      ],
    }).compile();

    controller = module.get<PlanItemController>(PlanItemController);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });

  describe('create', () => {
    it('should delegate to service with planingId', async () => {
      const dto = { pt_video_id: 1, body_part: 'Knee' } as any;
      mockPlanItemService.create.mockResolvedValue({ id: 1 });

      await controller.create(42, dto);

      expect(mockPlanItemService.create).toHaveBeenCalledWith(42, dto);
    });
  });

  describe('findAll', () => {
    it('should delegate to service with planingId', async () => {
      mockPlanItemService.findAll.mockResolvedValue([]);

      await controller.findAll(42);

      expect(mockPlanItemService.findAll).toHaveBeenCalledWith(42);
    });
  });

  describe('findOne', () => {
    it('should delegate to service with id', async () => {
      mockPlanItemService.findOne.mockResolvedValue({ id: 1 });

      await controller.findOne(1);

      expect(mockPlanItemService.findOne).toHaveBeenCalledWith(1);
    });
  });

  describe('update', () => {
    it('should delegate to service with id and dto', async () => {
      const dto = { reps: 15 } as any;
      mockPlanItemService.update.mockResolvedValue({ id: 1 });

      await controller.update(1, dto);

      expect(mockPlanItemService.update).toHaveBeenCalledWith(1, dto);
    });
  });

  describe('remove', () => {
    it('should delegate to service with id', async () => {
      mockPlanItemService.remove.mockResolvedValue({ affected: 1 });

      await controller.remove(1);

      expect(mockPlanItemService.remove).toHaveBeenCalledWith(1);
    });
  });
});
