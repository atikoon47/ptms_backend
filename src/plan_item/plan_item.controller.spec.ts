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
    it('should delegate with planingId, userId and role', async () => {
      const dto = { pt_video_id: 1, body_part: 'Knee' } as any;
      const req = { user: { userId: 10, role: 'PT' } };
      mockPlanItemService.create.mockResolvedValue({ id: 1 });

      await controller.create(42, dto, req);

      expect(mockPlanItemService.create).toHaveBeenCalledWith(
        42,
        dto,
        10,
        'PT',
      );
    });
  });

  describe('findAll', () => {
    it('should delegate with planingId', async () => {
      mockPlanItemService.findAll.mockResolvedValue([]);

      await controller.findAll(42);

      expect(mockPlanItemService.findAll).toHaveBeenCalledWith(42);
    });
  });

  describe('findOne', () => {
    it('should delegate with planingId and id', async () => {
      mockPlanItemService.findOne.mockResolvedValue({ id: 1 });

      await controller.findOne(42, 1);

      expect(mockPlanItemService.findOne).toHaveBeenCalledWith(1, 42);
    });
  });

  describe('update', () => {
    it('should delegate with planingId, userId and role', async () => {
      const dto = { reps: 15 } as any;
      const req = { user: { userId: 10, role: 'PT' } };
      mockPlanItemService.update.mockResolvedValue({ id: 1 });

      await controller.update(42, 1, dto, req);

      expect(mockPlanItemService.update).toHaveBeenCalledWith(
        1,
        42,
        dto,
        10,
        'PT',
      );
    });
  });

  describe('remove', () => {
    it('should delegate with planingId, userId and role', async () => {
      const req = { user: { userId: 10, role: 'PT' } };
      mockPlanItemService.remove.mockResolvedValue({ affected: 1 });

      await controller.remove(42, 1, req);

      expect(mockPlanItemService.remove).toHaveBeenCalledWith(
        1,
        42,
        10,
        'PT',
      );
    });
  });
});
