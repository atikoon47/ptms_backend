import * as dotenv from 'dotenv';
import * as path from 'path';
dotenv.config({ path: path.resolve(__dirname, '../.env.test'), quiet: true });

import {
  Controller,
  Get,
  INestApplication,
  Req,
  UseGuards,
  ValidationPipe,
} from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { TypeOrmModule, getRepositoryToken } from '@nestjs/typeorm';
import { DataSource, Repository } from 'typeorm';
import request from 'supertest';
import { App } from 'supertest/types';
import * as bcrypt from 'bcrypt';
import { AuthModule } from '../src/auth/auth.module';
import { JwtAuthGuard } from '../src/auth/guards/jwt-auth.guard';
import { user } from '../src/users/entities/user.entity';
import { pt } from '../src/pt/entities/pt.entity';
import { patient } from '../src/patient/entities/patient.entity';
import { staff } from '../src/staff/entities/staff.entity';
import { planing } from '../src/planing/entities/planing.entity';
import { PlanItem } from '../src/plan_item/entities/plan_item.entity';
import { PtVideo } from '../src/pt_video/entities/pt_video.entity';
import { PatientVideo } from '../src/patient_video/entities/patient_video.entity';
import { RoleEnum } from '../src/users/enums/role.enum';

@Controller('auth-test')
class ProtectedAuthTestController {
  @UseGuards(JwtAuthGuard)
  @Get('protected')
  getProtected(
    @Req() req: { user: { userId: number; username: string; role: string } },
  ) {
    return req.user;
  }
}

describe('Auth integration (real database)', () => {
  let app: INestApplication<App>;
  let dataSource: DataSource;
  let userRepository: Repository<user>;

  const testPrefix = 'it_auth_';

  const createRegisterPayload = (role: RoleEnum, suffix: string) => ({
    username: `${testPrefix}${suffix}`,
    email: `${testPrefix}${suffix}@example.com`,
    password: 'password123',
    role,
    full_name: `Integration ${role} ${suffix}`,
    phone_number: '0812345678',
  });

  const cleanupTestUsers = async () => {
    if (!dataSource?.isInitialized) {
      return;
    }

    await dataSource.query(
      `
        DELETE FROM staff
        WHERE user_id IN (
          SELECT id FROM users WHERE username LIKE $1
        )
      `,
      [`${testPrefix}%`],
    );
    await dataSource.query(
      `
        DELETE FROM patient
        WHERE user_id IN (
          SELECT id FROM users WHERE username LIKE $1
        )
      `,
      [`${testPrefix}%`],
    );
    await dataSource.query(
      `
        DELETE FROM pt
        WHERE user_id IN (
          SELECT id FROM users WHERE username LIKE $1
        )
      `,
      [`${testPrefix}%`],
    );
    await dataSource.query(`DELETE FROM users WHERE username LIKE $1`, [
      `${testPrefix}%`,
    ]);
  };

  beforeAll(async () => {
    jest.setTimeout(30000);

    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [
        TypeOrmModule.forRoot({
          type: 'postgres',
          host: process.env.DB_HOST,
          port: Number(process.env.DB_PORT),
          username: process.env.DATABASE_USERNAME,
          password: process.env.DATABASE_PASSWORD,
          database: process.env.DB_NAME,
          entities: [
            user,
            pt,
            patient,
            staff,
            planing,
            PlanItem,
            PtVideo,
            PatientVideo,
          ],
          synchronize: false,
        }),
        AuthModule,
      ],
      controllers: [ProtectedAuthTestController],
    }).compile();

    app = moduleFixture.createNestApplication({ logger: false });
    app.setGlobalPrefix('api');
    app.useGlobalPipes(
      new ValidationPipe({ transform: true, whitelist: true }),
    );
    await app.init();

    dataSource = moduleFixture.get(DataSource);
    userRepository = moduleFixture.get<Repository<user>>(
      getRepositoryToken(user),
    );
    await cleanupTestUsers();
  });

  beforeEach(async () => {
    await cleanupTestUsers();
  });

  afterAll(async () => {
    await cleanupTestUsers();
    if (app) {
      await app.close();
    }
  });

  it('registers a PT user and persists a hashed password with a PT profile', async () => {
    const payload = createRegisterPayload(RoleEnum.PT, 'pt-register');

    const response = await request(app.getHttpServer())
      .post('/api/auth/register')
      .send(payload)
      .expect(201);

    expect(response.body).toEqual(
      expect.objectContaining({
        id: expect.any(Number),
        username: payload.username,
        email: payload.email,
        user_role: RoleEnum.PT,
      }),
    );

    const persistedUser = await userRepository.findOne({
      where: { username: payload.username },
      relations: ['pt'],
    });

    expect(persistedUser).toBeTruthy();
    expect(persistedUser?.password_hash).not.toBe(payload.password);
    expect(
      await bcrypt.compare(payload.password, persistedUser!.password_hash),
    ).toBe(true);
    expect(persistedUser?.pt).toBeTruthy();
    expect(persistedUser?.pt.user_id).toBe(persistedUser?.id);
  });

  it('rejects duplicate registration against the real database', async () => {
    const payload = createRegisterPayload(RoleEnum.Patient, 'duplicate-email');

    await request(app.getHttpServer())
      .post('/api/auth/register')
      .send(payload)
      .expect(201);

    await request(app.getHttpServer())
      .post('/api/auth/register')
      .send({
        ...payload,
        username: `${payload.username}-second`,
      })
      .expect(409);
  });

  it('returns patient_id on login when the patient relation exists in the database', async () => {
    const payload = createRegisterPayload(RoleEnum.Patient, 'patient-login');

    await request(app.getHttpServer())
      .post('/api/auth/register')
      .send(payload)
      .expect(201);

    const response = await request(app.getHttpServer())
      .post('/api/auth/login')
      .send({
        username: payload.username,
        password: payload.password,
      })
      .expect(201);

    expect(response.body).toEqual(
      expect.objectContaining({
        access_token: expect.any(String),
        token_type: 'Bearer',
        role: RoleEnum.Patient,
        user_id: expect.any(Number),
        patient_id: expect.any(Number),
      }),
    );
  });

  it('returns pt_id on login when the PT relation exists in the database', async () => {
    const payload = createRegisterPayload(RoleEnum.PT, 'pt-login');

    await request(app.getHttpServer())
      .post('/api/auth/register')
      .send(payload)
      .expect(201);

    const response = await request(app.getHttpServer())
      .post('/api/auth/login')
      .send({
        username: payload.username,
        password: payload.password,
      })
      .expect(201);

    expect(response.body).toEqual(
      expect.objectContaining({
        access_token: expect.any(String),
        token_type: 'Bearer',
        role: RoleEnum.PT,
        user_id: expect.any(Number),
        pt_id: expect.any(Number),
      }),
    );
  });

  it('uses the generated JWT to access a protected route through JwtAuthGuard', async () => {
    const payload = createRegisterPayload(RoleEnum.PT, 'jwt-protected');

    await request(app.getHttpServer())
      .post('/api/auth/register')
      .send(payload)
      .expect(201);

    const loginResponse = await request(app.getHttpServer())
      .post('/api/auth/login')
      .send({
        username: payload.username,
        password: payload.password,
      })
      .expect(201);

    const protectedResponse = await request(app.getHttpServer())
      .get('/api/auth-test/protected')
      .set('Authorization', `Bearer ${loginResponse.body.access_token}`)
      .expect(200);

    expect(protectedResponse.body).toEqual({
      userId: loginResponse.body.user_id,
      username: payload.username,
      role: RoleEnum.PT,
    });
  });

  it('rejects invalid credentials against the real database', async () => {
    const payload = createRegisterPayload(RoleEnum.PT, 'wrong-password');

    await request(app.getHttpServer())
      .post('/api/auth/register')
      .send(payload)
      .expect(201);

    await request(app.getHttpServer())
      .post('/api/auth/login')
      .send({
        username: payload.username,
        password: 'wrongpassword',
      })
      .expect(401);
  });

  it('rolls back the user when profile persistence fails during registration', async () => {
    const payload = {
      ...createRegisterPayload(RoleEnum.PT, 'profile-failure'),
      full_name: 'A'.repeat(101),
    };

    await request(app.getHttpServer())
      .post('/api/auth/register')
      .send(payload)
      .expect(500);

    const persistedUser = await userRepository.findOne({
      where: { username: payload.username },
      relations: ['pt'],
    });

    expect(persistedUser).toBeNull();
  });
});
