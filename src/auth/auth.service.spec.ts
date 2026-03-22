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

describe('AuthService', () => {
  let service: AuthService;
  let jwtService: JwtService;

  const mockUserRepository = {
    findOne: jest.fn(),
    save: jest.fn(),
    find: jest.fn(),
  };

  const mockPtRepository = {
    save: jest.fn(),
  };

  const mockPatientRepository = {
    save: jest.fn(),
  };

  const mockStaffRepository = {
    save: jest.fn(),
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
          provide: getRepositoryToken(pt),
          useValue: mockPtRepository,
        },
        {
          provide: getRepositoryToken(patient),
          useValue: mockPatientRepository,
        },
        {
          provide: getRepositoryToken(staff),
          useValue: mockStaffRepository,
        },
        {
          provide: JwtService,
          useValue: mockJwtService,
        },
      ],
    }).compile();

    service = module.get<AuthService>(AuthService);
    jwtService = module.get<JwtService>(JwtService);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('register', () => {
    it('should register a new PT user successfully', async () => {
      const registerDto = {
        username: 'ptuser',
        email: 'pt@example.com',
        password: 'password123',
        role: RoleEnum.PT,
        full_name: 'PT User',
        phone_number: '1234567890',
      };

      mockUserRepository.findOne.mockResolvedValue(null);
      mockUserRepository.save.mockResolvedValue({ id: 1, ...registerDto });
      mockPtRepository.save.mockResolvedValue({ id: 1, user_id: 1 });
      mockJwtService.signAsync.mockResolvedValue('token');

      const result = await service.register(registerDto);

      expect(result).toBeDefined();
      expect(mockUserRepository.save).toHaveBeenCalled();
      expect(mockPtRepository.save).toHaveBeenCalledWith(
        expect.objectContaining({ user_id: 1 }),
      );
    });

    it('should register a new Patient user successfully', async () => {
      const registerDto = {
        username: 'patientuser',
        email: 'patient@example.com',
        password: 'password123',
        role: RoleEnum.Patient,
        full_name: 'Patient User',
        phone_number: '1234567890',
      };

      mockUserRepository.findOne.mockResolvedValue(null);
      mockUserRepository.save.mockResolvedValue({ id: 2, ...registerDto });
      mockPatientRepository.save.mockResolvedValue({ id: 1, user_id: 2 });

      const result = await service.register(registerDto);

      expect(result).toBeDefined();
      expect(mockPatientRepository.save).toHaveBeenCalledWith(
        expect.objectContaining({ user_id: 2 }),
      );
    });

    it('should throw ConflictException when email already exists', async () => {
      const registerDto = {
        username: 'newuser',
        email: 'existing@example.com',
        password: 'password123',
        role: RoleEnum.Patient,
        full_name: 'New User',
        phone_number: '1234567890',
      };

      mockUserRepository.findOne.mockResolvedValue({
        email: 'existing@example.com',
      });

      await expect(service.register(registerDto)).rejects.toThrow(
        ConflictException,
      );
    });

    it('should throw ConflictException when username already exists', async () => {
      const registerDto = {
        username: 'existinguser',
        email: 'new@example.com',
        password: 'password123',
        role: RoleEnum.Patient,
        full_name: 'Existing User',
        phone_number: '1234567890',
      };

      mockUserRepository.findOne.mockResolvedValueOnce(null);
      mockUserRepository.findOne.mockResolvedValueOnce({
        username: 'existinguser',
      });

      await expect(service.register(registerDto)).rejects.toThrow(
        ConflictException,
      );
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
