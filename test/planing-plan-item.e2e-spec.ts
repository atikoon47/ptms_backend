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
import { PlanItemController } from '../src/plan_item/plan_item.controller';
import { PlanItemService } from '../src/plan_item/plan_item.service';
import { PlaningController } from '../src/planing/planing.controller';
import { PlaningService } from '../src/planing/planing.service';
import { RoleEnum } from '../src/users/enums/role.enum';

class TestAuthGuard implements CanActivate {
  canActivate(context: ExecutionContext): boolean {
    const req = context.switchToHttp().getRequest();
    req.user = {
      userId: Number(req.headers['x-user-id'] ?? 10),
      role: String(req.headers['x-role'] ?? RoleEnum.PT),
    };
    return true;
  }
}

class AllowRolesGuard implements CanActivate {
  canActivate(): boolean {
    return true;
  }
}

describe('Planing and PlanItem (e2e)', () => {
  let app: INestApplication<App>;

  const mockPlaningService = {
    create: jest.fn(),
    findAll: jest.fn(),
    findByPatientId: jest.fn(),
    findOne: jest.fn(),
    update: jest.fn(),
    remove: jest.fn(),
  };

  const mockPlanItemService = {
    create: jest.fn(),
    findAll: jest.fn(),
    findOne: jest.fn(),
    update: jest.fn(),
    remove: jest.fn(),
  };

  beforeAll(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      controllers: [PlaningController, PlanItemController],
      providers: [
        {
          provide: PlaningService,
          useValue: mockPlaningService,
        },
        {
          provide: PlanItemService,
          useValue: mockPlanItemService,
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

  it('rejects invalid page query with 400', async () => {
    await request(app.getHttpServer())
      .get('/api/planing?page=0&limit=20')
      .set('x-user-id', '10')
      .set('x-role', RoleEnum.PT)
      .expect(400);
  });

  it('rejects invalid limit query with 400', async () => {
    await request(app.getHttpServer())
      .get('/api/planing?page=1&limit=101')
      .set('x-user-id', '10')
      .set('x-role', RoleEnum.PT)
      .expect(400);
  });

  it('passes validated pagination and user context to findByPatientId', async () => {
    mockPlaningService.findByPatientId.mockResolvedValue({
      data: [],
      total: 0,
      page: 2,
      limit: 5,
    });

    await request(app.getHttpServer())
      .get('/api/planing?patient_id=5&page=2&limit=5')
      .set('x-user-id', '22')
      .set('x-role', RoleEnum.Patient)
      .expect(200);

    expect(mockPlaningService.findByPatientId).toHaveBeenCalledWith(
      5,
      22,
      RoleEnum.Patient,
      2,
      5,
    );
  });

  it('passes planingId to plan item list endpoint', async () => {
    mockPlanItemService.findAll.mockResolvedValue([]);

    await request(app.getHttpServer())
      .get('/api/planing/42/plan-items')
      .set('x-user-id', '10')
      .set('x-role', RoleEnum.PT)
      .expect(200);

    expect(mockPlanItemService.findAll).toHaveBeenCalledWith(42);
  });

  it('passes nested ids to plan item detail endpoint', async () => {
    mockPlanItemService.findOne.mockResolvedValue({ id: 7, planing_id: 42 });

    await request(app.getHttpServer())
      .get('/api/planing/42/plan-items/7')
      .set('x-user-id', '10')
      .set('x-role', RoleEnum.PT)
      .expect(200);

    expect(mockPlanItemService.findOne).toHaveBeenCalledWith(7, 42);
  });
});
