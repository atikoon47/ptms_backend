import {
  BadRequestException,
  INestApplication,
  NotFoundException,
  ValidationPipe,
} from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import request from 'supertest';
import { App } from 'supertest/types';
import { PtVideoController } from '../src/pt_video/pt_video.controller';
import { PtVideoService } from '../src/pt_video/pt_video.service';
import { JwtAuthGuard } from '../src/auth/guards/jwt-auth.guard';

describe('PtVideoController (e2e)', () => {
  let app: INestApplication<App>;

  const mockPtVideoService = {
    create: jest.fn(),
    findAll: jest.fn(),
    findOne: jest.fn(),
    update: jest.fn(),
    remove: jest.fn(),
  };

  // Simulates an authenticated PT user by default
  const mockJwtAuthGuard = {
    canActivate: jest.fn().mockImplementation((context) => {
      const req = context.switchToHttp().getRequest();
      req.user = { userId: 7, role: 'PT' };
      return true;
    }),
  };

  beforeAll(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      controllers: [PtVideoController],
      providers: [
        {
          provide: PtVideoService,
          useValue: mockPtVideoService,
        },
      ],
    })
      .overrideGuard(JwtAuthGuard)
      .useValue(mockJwtAuthGuard)
      .compile();

    app = moduleFixture.createNestApplication();
    app.setGlobalPrefix('api');
    app.useGlobalPipes(
      new ValidationPipe({ transform: true, whitelist: true }),
    );
    await app.init();
  });

  afterEach(() => {
    jest.clearAllMocks();
    // Reset guard to allow access by default
    mockJwtAuthGuard.canActivate.mockImplementation((context) => {
      const req = context.switchToHttp().getRequest();
      req.user = { userId: 7, role: 'PT' };
      return true;
    });
  });

  afterAll(async () => {
    await app.close();
  });

  // ─── POST /api/pt-video (upload) ──────────────────────────

  describe('POST /api/pt-video', () => {
    it('accepts a valid multipart upload and delegates to the service', async () => {
      const expectedVideo = {
        id: 1,
        title: 'Elbow Flexion',
        body_part: 'Elbow',
      };
      mockPtVideoService.create.mockResolvedValue(expectedVideo);

      const res = await request(app.getHttpServer())
        .post('/api/pt-video')
        .field('title', 'Elbow Flexion')
        .field('body_part', 'Elbow')
        .attach('file', Buffer.from('fake-video-content'), 'test-video.mp4')
        .expect(201);

      expect(res.body).toEqual(expectedVideo);
      expect(mockPtVideoService.create).toHaveBeenCalledWith(
        expect.objectContaining({ title: 'Elbow Flexion', body_part: 'Elbow' }),
        7,
        expect.stringContaining('/uploads/pt_video/'),
      );
    });

    it('returns 400 when file is missing', async () => {
      await request(app.getHttpServer())
        .post('/api/pt-video')
        .field('title', 'Elbow Flexion')
        .field('body_part', 'Elbow')
        .expect(400);

      expect(mockPtVideoService.create).not.toHaveBeenCalled();
    });

    it('returns 400 when title is missing', async () => {
      await request(app.getHttpServer())
        .post('/api/pt-video')
        .field('body_part', 'Elbow')
        .attach('file', Buffer.from('fake-video'), 'test.mp4')
        .expect(400);

      expect(mockPtVideoService.create).not.toHaveBeenCalled();
    });

    it('returns 400 when body_part is invalid enum value', async () => {
      await request(app.getHttpServer())
        .post('/api/pt-video')
        .field('title', 'Test Video')
        .field('body_part', 'InvalidPart')
        .attach('file', Buffer.from('fake-video'), 'test.mp4')
        .expect(400);

      expect(mockPtVideoService.create).not.toHaveBeenCalled();
    });

    it('returns 401 when JWT token is missing', async () => {
      mockJwtAuthGuard.canActivate.mockReturnValue(false);

      await request(app.getHttpServer())
        .post('/api/pt-video')
        .field('title', 'Test Video')
        .field('body_part', 'Elbow')
        .attach('file', Buffer.from('fake-video'), 'test.mp4')
        .expect(403);

      expect(mockPtVideoService.create).not.toHaveBeenCalled();
    });

    it('returns 404 when PT profile is missing', async () => {
      mockPtVideoService.create.mockRejectedValue(
        new NotFoundException('PT profile not found for this user'),
      );

      const res = await request(app.getHttpServer())
        .post('/api/pt-video')
        .field('title', 'Elbow Flexion')
        .field('body_part', 'Elbow')
        .attach('file', Buffer.from('fake-video'), 'test.mp4')
        .expect(404);

      expect(res.body.message).toBe('PT profile not found for this user');
    });
  });

  // ─── GET /api/pt-video ────────────────────────────────────

  describe('GET /api/pt-video', () => {
    it('returns all videos', async () => {
      const videos = [{ id: 1 }, { id: 2 }];
      mockPtVideoService.findAll.mockResolvedValue(videos);

      const res = await request(app.getHttpServer())
        .get('/api/pt-video')
        .expect(200);

      expect(res.body).toEqual(videos);
    });
  });

  // ─── GET /api/pt-video/:id ────────────────────────────────

  describe('GET /api/pt-video/:id', () => {
    it('returns a single video by id', async () => {
      const video = { id: 5, title: 'Test' };
      mockPtVideoService.findOne.mockResolvedValue(video);

      const res = await request(app.getHttpServer())
        .get('/api/pt-video/5')
        .expect(200);

      expect(res.body).toEqual(video);
      expect(mockPtVideoService.findOne).toHaveBeenCalledWith(5);
    });
  });

  // ─── PATCH /api/pt-video/:id ──────────────────────────────

  describe('PATCH /api/pt-video/:id', () => {
    it('updates a video', async () => {
      mockPtVideoService.update.mockResolvedValue({ affected: 1 });

      const res = await request(app.getHttpServer())
        .patch('/api/pt-video/5')
        .send({ title: 'Updated Title' })
        .expect(200);

      expect(res.body).toEqual({ affected: 1 });
      expect(mockPtVideoService.update).toHaveBeenCalledWith(
        5,
        expect.objectContaining({ title: 'Updated Title' }),
      );
    });

    it('returns 404 when updating non-existent video', async () => {
      mockPtVideoService.update.mockRejectedValue(
        new NotFoundException('PT video not found'),
      );

      await request(app.getHttpServer())
        .patch('/api/pt-video/999')
        .send({ title: 'Updated' })
        .expect(404);
    });
  });

  // ─── DELETE /api/pt-video/:id ─────────────────────────────

  describe('DELETE /api/pt-video/:id', () => {
    it('deletes a video', async () => {
      mockPtVideoService.remove.mockResolvedValue({ affected: 1 });

      const res = await request(app.getHttpServer())
        .delete('/api/pt-video/5')
        .expect(200);

      expect(res.body).toEqual({ affected: 1 });
      expect(mockPtVideoService.remove).toHaveBeenCalledWith(5);
    });

    it('returns 404 when deleting non-existent video', async () => {
      mockPtVideoService.remove.mockRejectedValue(
        new NotFoundException('PT video not found'),
      );

      await request(app.getHttpServer())
        .delete('/api/pt-video/999')
        .expect(404);
    });
  });
});
