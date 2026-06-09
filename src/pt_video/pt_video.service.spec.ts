import { HttpService } from '@nestjs/axios';
import { NotFoundException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { body_part_type } from 'src/enum/body_part_type.enum';
import { pt } from 'src/pt/entities/pt.entity';
import { PtVideo } from './entities/pt_video.entity';
import { PtVideoService } from './pt_video.service';

jest.mock('form-data', () =>
  jest.fn().mockImplementation(() => ({
    append: jest.fn(),
    getHeaders: jest.fn().mockReturnValue({}),
  })),
);

describe('PtVideoService', () => {
  let service: PtVideoService;

  const mockPtVideoRepository = {
    create: jest.fn(),
    save: jest.fn(),
    find: jest.fn(),
    findOne: jest.fn(),
    findOneBy: jest.fn(),
    update: jest.fn(),
    delete: jest.fn(),
  };

  const mockPtRepository = {
    findOne: jest.fn(),
  };

  const mockHttpService = {
    axiosRef: {
      post: jest.fn(),
    },
  };

  const mockConfigService = {
    get: jest.fn(),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        PtVideoService,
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
        {
          provide: ConfigService,
          useValue: mockConfigService,
        },
      ],
    }).compile();

    service = module.get<PtVideoService>(PtVideoService);
  });

  afterEach(() => {
    jest.clearAllMocks();
    jest.restoreAllMocks();
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('create', () => {
    const createDto = {
      title: 'Basic Elbow Flexion',
      body_part: body_part_type.Elbow,
    };

    it('creates a PT video and stores AI ROM as target_angle', async () => {
      const profile = { id: 11, user_id: 7 };
      const created = {
        id: 5,
        ...createDto,
        pt_id: 11,
        video_url: '/uploads/pt_video/video.mp4',
      };
      const finalVideo = {
        ...created,
        target_angle: 145,
      };

      jest
        .spyOn(require('fs'), 'createReadStream')
        .mockReturnValue({} as never);
      mockPtRepository.findOne.mockResolvedValue(profile);
      mockPtVideoRepository.create.mockReturnValue(created);
      mockPtVideoRepository.save.mockResolvedValue(created);
      mockConfigService.get.mockReturnValue('http://ai-service');
      mockHttpService.axiosRef.post.mockResolvedValue({ data: { rom: 145 } });
      mockPtVideoRepository.findOne.mockResolvedValue(finalVideo);

      const result = await service.create(
        createDto,
        7,
        '/uploads/pt_video/video.mp4',
      );

      expect(result).toEqual(finalVideo);
      expect(mockPtVideoRepository.create).toHaveBeenCalledWith({
        ...createDto,
        pt_id: 11,
        video_url: '/uploads/pt_video/video.mp4',
      });
      expect(mockPtVideoRepository.update).toHaveBeenCalledWith(5, {
        target_angle: 145,
      });
      expect(mockHttpService.axiosRef.post).toHaveBeenCalledWith(
        'http://ai-service/analyze',
        expect.anything(),
        { headers: {} },
      );
    });

    it('still returns the saved video when AI analysis fails', async () => {
      const profile = { id: 11, user_id: 7 };
      const created = {
        id: 5,
        ...createDto,
        pt_id: 11,
        video_url: '/uploads/pt_video/video.mp4',
      };
      const consoleSpy = jest
        .spyOn(console, 'error')
        .mockImplementation(() => undefined);

      jest
        .spyOn(require('fs'), 'createReadStream')
        .mockReturnValue({} as never);
      mockPtRepository.findOne.mockResolvedValue(profile);
      mockPtVideoRepository.create.mockReturnValue(created);
      mockPtVideoRepository.save.mockResolvedValue(created);
      mockConfigService.get.mockReturnValue(undefined);
      mockHttpService.axiosRef.post.mockRejectedValue(new Error('timeout'));
      mockPtVideoRepository.findOne.mockResolvedValue(created);

      const result = await service.create(
        createDto,
        7,
        '/uploads/pt_video/video.mp4',
      );

      expect(result).toEqual(created);
      expect(mockPtVideoRepository.update).not.toHaveBeenCalled();
      expect(consoleSpy).toHaveBeenCalledWith(
        'FastAPI analyze failed:',
        'timeout',
      );
    });

    it('throws when the user has no PT profile', async () => {
      mockPtRepository.findOne.mockResolvedValue(null);

      await expect(
        service.create(createDto, 999, '/uploads/pt_video/video.mp4'),
      ).rejects.toThrow(
        new NotFoundException('PT profile not found for this user'),
      );
    });

    it('does not update target_angle when AI returns invalid response shape', async () => {
      const profile = { id: 11, user_id: 7 };
      const created = {
        id: 5,
        ...createDto,
        pt_id: 11,
        video_url: '/uploads/pt_video/video.mp4',
      };

      jest
        .spyOn(require('fs'), 'createReadStream')
        .mockReturnValue({} as never);
      mockPtRepository.findOne.mockResolvedValue(profile);
      mockPtVideoRepository.create.mockReturnValue(created);
      mockPtVideoRepository.save.mockResolvedValue(created);
      mockConfigService.get.mockReturnValue('http://ai-service');
      // AI returns success but without rom field
      mockHttpService.axiosRef.post.mockResolvedValue({
        data: { status: 'ok' },
      });
      mockPtVideoRepository.findOne.mockResolvedValue(created);

      const result = await service.create(
        createDto,
        7,
        '/uploads/pt_video/video.mp4',
      );

      expect(result).toEqual(created);
      expect(mockPtVideoRepository.update).not.toHaveBeenCalled();
    });

    it('preserves rom value of 0 as a valid target_angle', async () => {
      const profile = { id: 11, user_id: 7 };
      const created = {
        id: 5,
        ...createDto,
        pt_id: 11,
        video_url: '/uploads/pt_video/video.mp4',
      };
      const finalVideo = { ...created, target_angle: 0 };

      jest
        .spyOn(require('fs'), 'createReadStream')
        .mockReturnValue({} as never);
      mockPtRepository.findOne.mockResolvedValue(profile);
      mockPtVideoRepository.create.mockReturnValue(created);
      mockPtVideoRepository.save.mockResolvedValue(created);
      mockConfigService.get.mockReturnValue('http://ai-service');
      // AI returns rom: 0 which is a valid measurement
      mockHttpService.axiosRef.post.mockResolvedValue({ data: { rom: 0 } });
      mockPtVideoRepository.findOne.mockResolvedValue(finalVideo);

      await service.create(createDto, 7, '/uploads/pt_video/video.mp4');

      // rom: 0 is a valid angle — must NOT be treated as missing
      expect(mockPtVideoRepository.update).toHaveBeenCalledWith(5, {
        target_angle: 0,
      });
    });
  });

  describe('findAll', () => {
    it('returns all PT videos', async () => {
      const videos = [{ id: 1 }, { id: 2 }];
      mockPtVideoRepository.find.mockResolvedValue(videos);

      const result = await service.findAll();

      expect(result).toEqual(videos);
      expect(mockPtVideoRepository.find).toHaveBeenCalled();
    });
  });

  describe('findOne', () => {
    it('returns a PT video by id', async () => {
      const video = { id: 1 };
      mockPtVideoRepository.findOne.mockResolvedValue(video);

      const result = await service.findOne(1);

      expect(result).toEqual(video);
      expect(mockPtVideoRepository.findOne).toHaveBeenCalledWith({
        where: { id: 1 },
      });
    });

    it('returns null when the PT video does not exist', async () => {
      mockPtVideoRepository.findOne.mockResolvedValue(null);

      await expect(service.findOne(999)).resolves.toBeNull();
    });
  });

  describe('update', () => {
    it('updates an existing PT video', async () => {
      const updateDto = { title: 'Updated' };
      mockPtVideoRepository.findOneBy.mockResolvedValue({ id: 1 });
      mockPtVideoRepository.update.mockResolvedValue({ affected: 1 });

      const result = await service.update(1, updateDto);

      expect(result).toEqual({ affected: 1 });
      expect(mockPtVideoRepository.update).toHaveBeenCalledWith(1, updateDto);
    });

    it('throws when updating a missing PT video', async () => {
      mockPtVideoRepository.findOneBy.mockResolvedValue(null);

      await expect(service.update(999, { title: 'Updated' })).rejects.toThrow(
        new NotFoundException('PT video not found'),
      );
    });
  });

  describe('remove', () => {
    it('deletes an existing PT video', async () => {
      mockPtVideoRepository.findOneBy.mockResolvedValue({ id: 1 });
      mockPtVideoRepository.delete.mockResolvedValue({ affected: 1 });

      const result = await service.remove(1);

      expect(result).toEqual({ affected: 1 });
      expect(mockPtVideoRepository.delete).toHaveBeenCalledWith({ id: 1 });
    });

    it('throws when deleting a missing PT video', async () => {
      mockPtVideoRepository.findOneBy.mockResolvedValue(null);

      await expect(service.remove(999)).rejects.toThrow(
        new NotFoundException('PT video not found'),
      );
    });
  });
});
