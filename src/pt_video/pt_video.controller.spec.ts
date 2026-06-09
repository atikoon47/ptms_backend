/* eslint-disable @typescript-eslint/unbound-method */
import { BadRequestException } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { body_part_type } from 'src/enum/body_part_type.enum';
import { PtVideoController } from './pt_video.controller';
import { PtVideoService } from './pt_video.service';

describe('PtVideoController', () => {
  let controller: PtVideoController;
  let service: PtVideoService;

  const mockPtVideoService = {
    create: jest.fn(),
    findAll: jest.fn(),
    findOne: jest.fn(),
    update: jest.fn(),
    remove: jest.fn(),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [PtVideoController],
      providers: [
        {
          provide: PtVideoService,
          useValue: mockPtVideoService,
        },
      ],
    }).compile();

    controller = module.get<PtVideoController>(PtVideoController);
    service = module.get<PtVideoService>(PtVideoService);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });

  describe('create', () => {
    it('builds the stored URL path and forwards the PT user id', async () => {
      const file = { filename: 'video.mp4' } as Express.Multer.File;
      const dto = {
        title: 'Basic Elbow Flexion',
        body_part: body_part_type.Elbow,
      };
      const req = { user: { userId: 7 } };
      const expected = { id: 1, title: dto.title };

      mockPtVideoService.create.mockResolvedValue(expected);

      const result = await controller.create(file, dto, req);

      expect(result).toEqual(expected);
      expect(service.create).toHaveBeenCalledWith(
        dto,
        7,
        '/uploads/pt_video/video.mp4',
      );
    });

    it('throws when file is missing', () => {
      const dto = {
        title: 'Basic Elbow Flexion',
        body_part: body_part_type.Elbow,
      };
      const req = { user: { userId: 7 } };

      expect(() => controller.create(undefined as never, dto, req)).toThrow(
        new BadRequestException('file is required'),
      );
    });
  });

  describe('findAll', () => {
    it('delegates to the service', async () => {
      const expected = [{ id: 1 }, { id: 2 }];
      mockPtVideoService.findAll.mockResolvedValue(expected);

      const result = await controller.findAll();

      expect(result).toEqual(expected);
      expect(service.findAll).toHaveBeenCalled();
    });
  });

  describe('findOne', () => {
    it('converts the id param to number and delegates to the service', async () => {
      const expected = { id: 5 };
      mockPtVideoService.findOne.mockResolvedValue(expected);

      const result = await controller.findOne('5');

      expect(result).toEqual(expected);
      expect(service.findOne).toHaveBeenCalledWith(5);
    });
  });

  describe('update', () => {
    it('converts the id param to number and delegates to the service', async () => {
      const dto = { title: 'Updated title' };
      const expected = { affected: 1 };
      mockPtVideoService.update.mockResolvedValue(expected);

      const result = await controller.update('5', dto);

      expect(result).toEqual(expected);
      expect(service.update).toHaveBeenCalledWith(5, dto);
    });
  });

  describe('remove', () => {
    it('converts the id param to number and delegates to the service', async () => {
      const expected = { affected: 1 };
      mockPtVideoService.remove.mockResolvedValue(expected);

      const result = await controller.remove('5');

      expect(result).toEqual(expected);
      expect(service.remove).toHaveBeenCalledWith(5);
    });
  });
});
