import {
  CanActivate,
  ExecutionContext,
  INestApplication,
  ValidationPipe,
} from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import request from 'supertest';
import { App } from 'supertest/types';
import { JwtAuthGuard } from '../src/auth/guards/jwt-auth.guard';
import { RolesGuard } from '../src/auth/guards/roles.guard';
import { PatientVideoController } from '../src/patient_video/patient_video.controller';
import { PatientVideoService } from '../src/patient_video/patient_video.service';
import { RoleEnum } from '../src/users/enums/role.enum';

class TestAuthGuard implements CanActivate {
  canActivate(context: ExecutionContext): boolean {
    const req = context.switchToHttp().getRequest();
    req.user = {
      userId: Number(req.headers['x-user-id'] ?? 1),
      role: String(req.headers['x-role'] ?? RoleEnum.Patient),
    };
    return true;
  }
}

class AllowRolesGuard implements CanActivate {
  canActivate(): boolean {
    return true;
  }
}

describe('PatientVideoController (e2e)', () => {
  let app: INestApplication<App>;

  const mockPatientVideoService = {
    create: jest.fn(),
    findAll: jest.fn(),
    findOne: jest.fn(),
    progressVideo: jest.fn(),
    update: jest.fn(),
    ptReview: jest.fn(),
    reanalyze: jest.fn(),
    remove: jest.fn(),
  };

  beforeAll(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      controllers: [PatientVideoController],
      providers: [
        {
          provide: PatientVideoService,
          useValue: mockPatientVideoService,
        },
      ],
    })
      .overrideGuard(JwtAuthGuard)
      .useValue(new TestAuthGuard())
      .overrideGuard(RolesGuard)
      .useValue(new AllowRolesGuard())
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
  });

  afterAll(async () => {
    await app.close();
  });

  it('rejects invalid patient_id query with 400', async () => {
    await request(app.getHttpServer())
      .get('/api/patient-video?patient_id=0')
      .set('x-user-id', '1')
      .set('x-role', RoleEnum.Patient)
      .expect(400);
  });

  it('passes validated query and auth context to findAll', async () => {
    mockPatientVideoService.findAll.mockResolvedValue([]);

    await request(app.getHttpServer())
      .get('/api/patient-video?patient_id=5')
      .set('x-user-id', '22')
      .set('x-role', RoleEnum.Patient)
      .expect(200);

    expect(mockPatientVideoService.findAll).toHaveBeenCalledWith(
      { patient_id: 5 },
      22,
      RoleEnum.Patient,
    );
  });

  it('passes auth context to findOne', async () => {
    mockPatientVideoService.findOne.mockResolvedValue({ id: 1 });

    await request(app.getHttpServer())
      .get('/api/patient-video/1')
      .set('x-user-id', '22')
      .set('x-role', RoleEnum.Patient)
      .expect(200);

    expect(mockPatientVideoService.findOne).toHaveBeenCalledWith(
      1,
      22,
      RoleEnum.Patient,
    );
  });

  it('passes auth context to progress endpoint', async () => {
    mockPatientVideoService.progressVideo.mockResolvedValue([]);

    await request(app.getHttpServer())
      .get('/api/patient-video/5/progress')
      .set('x-user-id', '22')
      .set('x-role', RoleEnum.Patient)
      .expect(200);

    expect(mockPatientVideoService.progressVideo).toHaveBeenCalledWith(
      5,
      22,
      RoleEnum.Patient,
    );
  });

  it('rejects review requests without pt_score', async () => {
    await request(app.getHttpServer())
      .patch('/api/patient-video/1/review')
      .set('x-user-id', '22')
      .set('x-role', RoleEnum.PT)
      .send({ pt_review: 'Good' })
      .expect(400);
  });
});
