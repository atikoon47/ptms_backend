import { Test, TestingModule } from '@nestjs/testing';
import { AuthService } from './auth.service';
import { getRepositoryToken } from '@nestjs/typeorm';
import { user } from 'src/users/entities/user.entity';
import { pt } from 'src/pt/entities/pt.entity';
import { patient } from 'src/patient/entities/patient.entity';
import { staff } from 'src/staff/entities/staff.entity';
import { JwtService } from '@nestjs/jwt';
import { ConflictException, UnauthorizedException } from '@nestjs/common';
import * as bcrypt from 'bcrypt';
import { RoleEnum } from 'src/users/enums/role.enum';
import { DataSource } from 'typeorm';

describe('AuthService', () => {
  let service: AuthService;

  const mockUserRepository = {
    findOne: jest.fn(),
    save: jest.fn(),
    find: jest.fn(),
  };

  const mockTransactionManager = {
    save: jest.fn(),
  };

  const mockDataSource = {
    transaction: jest.fn(),
  };

  const mockJwtService = {
    signAsync: jest.fn(),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        AuthService,
        {
          provide: getRepositoryToken(user),
          useValue: mockUserRepository,
        },
        {
          provide: JwtService,
          useValue: mockJwtService,
        },
        {
          provide: DataSource,
          useValue: mockDataSource,
        },
      ],
    }).compile();

    service = module.get<AuthService>(AuthService);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('register', () => {
    const createRegisterDto = (role: RoleEnum) => ({
      username: `${role.toLowerCase().replace(/\s+/g, '-')}-user`,
      email: `${role.toLowerCase().replace(/\s+/g, '-') }@example.com`,
      password: 'password123',
      role,
      full_name: `${role} User`,
      phone_number: '1234567890',
    });

    it('should register a new PT user successfully', async () => {
      const registerDto = createRegisterDto(RoleEnum.PT);

      mockUserRepository.findOne.mockResolvedValue(null);
      mockDataSource.transaction.mockImplementation(async (callback) =>
        callback(mockTransactionManager),
      );
      mockTransactionManager.save.mockResolvedValueOnce({
        id: 1,
        username: registerDto.username,
        email: registerDto.email,
        password_hash: await bcrypt.hash(registerDto.password, 10),
        user_role: RoleEnum.PT,
      });
      mockTransactionManager.save.mockResolvedValueOnce({
        id: 1,
        user_id: 1,
      });

      const result = await service.register(registerDto);

      expect(result).toBeDefined();
      expect(mockTransactionManager.save).toHaveBeenCalledWith(
        user,
        expect.objectContaining({
          username: registerDto.username,
          email: registerDto.email,
          user_role: RoleEnum.PT,
          password_hash: expect.any(String),
        }),
      );
      expect(result.password_hash).not.toBe(registerDto.password);
      expect(
        await bcrypt.compare(registerDto.password, result.password_hash),
      ).toBe(true);
      expect(mockTransactionManager.save).toHaveBeenCalledWith(
        pt,
        expect.objectContaining({ user_id: 1 }),
      );
      expect(mockDataSource.transaction).toHaveBeenCalledTimes(1);
    });

    it('should register a new Patient user successfully', async () => {
      const registerDto = createRegisterDto(RoleEnum.Patient);

      mockUserRepository.findOne.mockResolvedValue(null);
      mockDataSource.transaction.mockImplementation(async (callback) =>
        callback(mockTransactionManager),
      );
      mockTransactionManager.save.mockResolvedValueOnce({
        id: 2,
        ...registerDto,
      });
      mockTransactionManager.save.mockResolvedValueOnce({
        id: 1,
        user_id: 2,
      });

      const result = await service.register(registerDto);

      expect(result).toBeDefined();
      expect(mockTransactionManager.save).toHaveBeenCalledWith(
        patient,
        expect.objectContaining({ user_id: 2 }),
      );
    });

    it('should register a new Admin user through the staff repository', async () => {
      const registerDto = createRegisterDto(RoleEnum.Admin);

      mockUserRepository.findOne.mockResolvedValue(null);
      mockDataSource.transaction.mockImplementation(async (callback) =>
        callback(mockTransactionManager),
      );
      mockTransactionManager.save.mockResolvedValueOnce({
        id: 3,
        ...registerDto,
      });
      mockTransactionManager.save.mockResolvedValueOnce({
        id: 1,
        user_id: 3,
      });

      const result = await service.register(registerDto);

      expect(result).toBeDefined();
      expect(mockTransactionManager.save).toHaveBeenCalledWith(
        staff,
        expect.objectContaining({ user_id: 3 }),
      );
    });

    it('should register a new Team PT user through the staff repository', async () => {
      const registerDto = createRegisterDto(RoleEnum.TeamPT);

      mockUserRepository.findOne.mockResolvedValue(null);
      mockDataSource.transaction.mockImplementation(async (callback) =>
        callback(mockTransactionManager),
      );
      mockTransactionManager.save.mockResolvedValueOnce({
        id: 4,
        ...registerDto,
      });
      mockTransactionManager.save.mockResolvedValueOnce({
        id: 2,
        user_id: 4,
      });

      const result = await service.register(registerDto);

      expect(result).toBeDefined();
      expect(mockTransactionManager.save).toHaveBeenCalledWith(
        staff,
        expect.objectContaining({ user_id: 4 }),
      );
    });

    it('should throw ConflictException when email already exists', async () => {
      const registerDto = createRegisterDto(RoleEnum.Patient);
      registerDto.email = 'existing@example.com';

      mockUserRepository.findOne.mockResolvedValue({
        email: 'existing@example.com',
      });

      await expect(service.register(registerDto)).rejects.toThrow(
        ConflictException,
      );
      expect(mockUserRepository.save).not.toHaveBeenCalled();
      expect(mockDataSource.transaction).not.toHaveBeenCalled();
    });

    it('should throw ConflictException when username already exists', async () => {
      const registerDto = createRegisterDto(RoleEnum.Patient);
      registerDto.username = 'existinguser';

      mockUserRepository.findOne.mockResolvedValueOnce(null);
      mockUserRepository.findOne.mockResolvedValueOnce({
        username: 'existinguser',
      });

      await expect(service.register(registerDto)).rejects.toThrow(
        ConflictException,
      );
      expect(mockUserRepository.save).not.toHaveBeenCalled();
      expect(mockDataSource.transaction).not.toHaveBeenCalled();
    });

    it('should propagate profile save failures from the registration transaction', async () => {
      const registerDto = createRegisterDto(RoleEnum.PT);

      mockUserRepository.findOne.mockResolvedValue(null);
      mockDataSource.transaction.mockImplementation(async (callback) =>
        callback(mockTransactionManager),
      );
      mockTransactionManager.save.mockResolvedValueOnce({
        id: 5,
        ...registerDto,
      });
      mockTransactionManager.save.mockRejectedValueOnce(
        new Error('profile save failed'),
      );

      await expect(service.register(registerDto)).rejects.toThrow(
        'profile save failed',
      );
      expect(mockDataSource.transaction).toHaveBeenCalledTimes(1);
    });
  });

  describe('login', () => {
    it('should login successfully and return token with user_id and role', async () => {
      const loginDto = { username: 'testuser', password: 'password123' };
      const mockUser = {
        id: 1,
        username: 'testuser',
        password_hash: await bcrypt.hash('password123', 10),
        user_role: RoleEnum.Patient,
      };

      mockUserRepository.findOne.mockResolvedValue(mockUser);
      mockJwtService.signAsync.mockResolvedValue('jwt-token');

      const result = await service.login(loginDto);

      expect(result).toEqual({
        access_token: 'jwt-token',
        token_type: 'Bearer',
        role: 'Patient',
        user_id: 1,
      });
      expect(mockJwtService.signAsync).toHaveBeenCalledWith({
        sub: 1,
        username: 'testuser',
        role: RoleEnum.Patient,
      });
    });

    it('should include patient_id when the logged-in user has a patient profile', async () => {
      const loginDto = { username: 'patientuser', password: 'password123' };
      const mockUser = {
        id: 5,
        username: 'patientuser',
        password_hash: await bcrypt.hash('password123', 10),
        user_role: RoleEnum.Patient,
        patient: { id: 99 },
      };

      mockUserRepository.findOne.mockResolvedValue(mockUser);
      mockJwtService.signAsync.mockResolvedValue('patient-jwt-token');

      const result = await service.login(loginDto);

      expect(result).toEqual({
        access_token: 'patient-jwt-token',
        token_type: 'Bearer',
        role: RoleEnum.Patient,
        user_id: 5,
        patient_id: 99,
      });
    });

    it('should include pt_id when the logged-in user has a PT profile', async () => {
      const loginDto = { username: 'ptuser', password: 'password123' };
      const mockUser = {
        id: 6,
        username: 'ptuser',
        password_hash: await bcrypt.hash('password123', 10),
        user_role: RoleEnum.PT,
        pt: { id: 77 },
      };

      mockUserRepository.findOne.mockResolvedValue(mockUser);
      mockJwtService.signAsync.mockResolvedValue('pt-jwt-token');

      const result = await service.login(loginDto);

      expect(result).toEqual({
        access_token: 'pt-jwt-token',
        token_type: 'Bearer',
        role: RoleEnum.PT,
        user_id: 6,
        pt_id: 77,
      });
    });

    it('should throw UnauthorizedException when user not found', async () => {
      const loginDto = { username: 'nonexistent', password: 'password123' };

      mockUserRepository.findOne.mockResolvedValue(null);

      await expect(service.login(loginDto)).rejects.toThrow(
        UnauthorizedException,
      );
    });

    it('should throw UnauthorizedException when password is incorrect', async () => {
      const loginDto = { username: 'testuser', password: 'wrongpassword' };
      const mockUser = {
        id: 1,
        username: 'testuser',
        password_hash: await bcrypt.hash('correctpassword', 10),
        user_role: RoleEnum.Patient,
      };

      mockUserRepository.findOne.mockResolvedValue(mockUser);

      await expect(service.login(loginDto)).rejects.toThrow(
        UnauthorizedException,
      );
    });
  });
});
