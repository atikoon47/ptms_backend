import {
  ConflictException,
  INestApplication,
  UnauthorizedException,
  ValidationPipe,
} from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import request from 'supertest';
import { App } from 'supertest/types';
import { AuthController } from '../src/auth/auth.controller';
import { AuthService } from '../src/auth/auth.service';
import { RoleEnum } from '../src/users/enums/role.enum';

describe('AuthController (e2e)', () => {
  let app: INestApplication<App>;

  const mockAuthService = {
    register: jest.fn(),
    login: jest.fn(),
  };

  beforeAll(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      controllers: [AuthController],
      providers: [
        {
          provide: AuthService,
          useValue: mockAuthService,
        },
      ],
    }).compile();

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

  describe('POST /api/auth/register', () => {
    const validRegisterPayload = {
      username: 'pt-user',
      email: 'pt@example.com',
      password: 'password123',
      role: RoleEnum.PT,
      full_name: 'PT User',
      phone_number: '1234567890',
    };

    it('accepts a valid registration payload and passes it to the service', async () => {
      mockAuthService.register.mockResolvedValue({
        id: 1,
        username: validRegisterPayload.username,
        email: validRegisterPayload.email,
        user_role: validRegisterPayload.role,
      });

      await request(app.getHttpServer())
        .post('/api/auth/register')
        .send(validRegisterPayload)
        .expect(201);

      expect(mockAuthService.register).toHaveBeenCalledWith(
        validRegisterPayload,
      );
    });

    it('rejects registration when email format is invalid', async () => {
      await request(app.getHttpServer())
        .post('/api/auth/register')
        .send({
          ...validRegisterPayload,
          email: 'not-an-email',
        })
        .expect(400);

      expect(mockAuthService.register).not.toHaveBeenCalled();
    });

    it('rejects registration when role is invalid', async () => {
      await request(app.getHttpServer())
        .post('/api/auth/register')
        .send({
          ...validRegisterPayload,
          role: 'Doctor',
        })
        .expect(400);

      expect(mockAuthService.register).not.toHaveBeenCalled();
    });

    it('rejects registration when required fields are missing', async () => {
      await request(app.getHttpServer())
        .post('/api/auth/register')
        .send({
          email: validRegisterPayload.email,
          password: validRegisterPayload.password,
          role: validRegisterPayload.role,
          full_name: validRegisterPayload.full_name,
        })
        .expect(400);

      expect(mockAuthService.register).not.toHaveBeenCalled();
    });

    it('returns conflict when the service rejects duplicate registration', async () => {
      mockAuthService.register.mockRejectedValue(
        new ConflictException('User or Email already exists'),
      );

      await request(app.getHttpServer())
        .post('/api/auth/register')
        .send(validRegisterPayload)
        .expect(409);
    });
  });

  describe('POST /api/auth/login', () => {
    const validLoginPayload = {
      username: 'patientuser',
      password: 'password123',
    };

    it('accepts valid credentials and returns the login response shape', async () => {
      mockAuthService.login.mockResolvedValue({
        access_token: 'jwt-token',
        token_type: 'Bearer',
        role: RoleEnum.Patient,
        user_id: 10,
        patient_id: 33,
      });

      await request(app.getHttpServer())
        .post('/api/auth/login')
        .send(validLoginPayload)
        .expect(201)
        .expect({
          access_token: 'jwt-token',
          token_type: 'Bearer',
          role: RoleEnum.Patient,
          user_id: 10,
          patient_id: 33,
        });

      expect(mockAuthService.login).toHaveBeenCalledWith(validLoginPayload);
    });

    it('rejects login when username is missing', async () => {
      await request(app.getHttpServer())
        .post('/api/auth/login')
        .send({ password: validLoginPayload.password })
        .expect(400);

      expect(mockAuthService.login).not.toHaveBeenCalled();
    });

    it('rejects login when password is missing', async () => {
      await request(app.getHttpServer())
        .post('/api/auth/login')
        .send({ username: validLoginPayload.username })
        .expect(400);

      expect(mockAuthService.login).not.toHaveBeenCalled();
    });

    it('returns unauthorized when the service rejects invalid credentials', async () => {
      mockAuthService.login.mockRejectedValue(
        new UnauthorizedException('user or password is incorrect'),
      );

      await request(app.getHttpServer())
        .post('/api/auth/login')
        .send(validLoginPayload)
        .expect(401);
    });
  });
});
