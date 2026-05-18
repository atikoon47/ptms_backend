import { Test, TestingModule } from '@nestjs/testing';
import { PlaningController } from './planing.controller';
import { PlaningService } from './planing.service';

describe('PlaningController', () => {
  let controller: PlaningController;

  const mockPlaningService = {
    create: jest.fn(),
    findAll: jest.fn(),
    findByPatientId: jest.fn(),
    findOne: jest.fn(),
    update: jest.fn(),
    remove: jest.fn(),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [PlaningController],
      providers: [
        {
          provide: PlaningService,
          useValue: mockPlaningService,
        },
      ],
    }).compile();

    controller = module.get<PlaningController>(PlaningController);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });

  describe('create', () => {
    it('should delegate to service with userId from JWT', async () => {
      const dto = { plan_name: 'test', patient_id: 1 } as any;
      const req = { user: { userId: 10, role: 'PT' } };
      mockPlaningService.create.mockResolvedValue({ id: 1 });

      await controller.create(dto, req);

      expect(mockPlaningService.create).toHaveBeenCalledWith(dto, 10);
    });
  });

  describe('findAll', () => {
    it('should pass userId and role to findByPatientId', async () => {
      const req = { user: { userId: 10, role: 'PT' } };
      mockPlaningService.findByPatientId.mockResolvedValue({
        data: [],
        total: 0,
      });

      await controller.findAll({ patient_id: 5, page: 1, limit: 20 }, req);

      expect(mockPlaningService.findByPatientId).toHaveBeenCalledWith(
        5,
        10,
        'PT',
        1,
        20,
      );
    });

    it('should delegate to findAll with userId and role', async () => {
      const req = { user: { userId: 10, role: 'PT' } };
      mockPlaningService.findAll.mockResolvedValue({
        data: [],
        total: 0,
      });

      await controller.findAll({ page: 1, limit: 20 }, req);

      expect(mockPlaningService.findAll).toHaveBeenCalledWith(
        10,
        'PT',
        1,
        20,
      );
    });
  });

  describe('findOne', () => {
    it('should pass userId and role to service', async () => {
      const req = { user: { userId: 20, role: 'Patient' } };
      mockPlaningService.findOne.mockResolvedValue({ id: 1 });

      await controller.findOne('1', req);

      expect(mockPlaningService.findOne).toHaveBeenCalledWith(
        1,
        20,
        'Patient',
      );
    });
  });

  describe('update', () => {
    it('should pass userId and role to service', async () => {
      const dto = { plan_name: 'updated' } as any;
      const req = { user: { userId: 10, role: 'PT' } };
      mockPlaningService.update.mockResolvedValue({ id: 1 });

      await controller.update('1', dto, req);

      expect(mockPlaningService.update).toHaveBeenCalledWith(
        1,
        dto,
        10,
        'PT',
      );
    });
  });

  describe('remove', () => {
    it('should pass userId and role to service', async () => {
      const req = { user: { userId: 10, role: 'PT' } };
      mockPlaningService.remove.mockResolvedValue({ affected: 1 });

      await controller.remove('1', req);

      expect(mockPlaningService.remove).toHaveBeenCalledWith(1, 10, 'PT');
    });
  });
});
