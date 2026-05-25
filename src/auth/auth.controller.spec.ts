import { Test, TestingModule } from '@nestjs/testing';
import { AuthController } from './auth.controller';
import { AuthService } from './auth.service';
import { UnauthorizedException, ConflictException } from '@nestjs/common';
import { RoleEnum } from 'src/users/enums/role.enum';

describe('AuthController', () => {
  let controller: AuthController;
  let authService: AuthService;

  const mockAuthService = {
    register: jest.fn(),
    login: jest.fn(),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [AuthController],
      providers: [
        {
          provide: AuthService,
          useValue: mockAuthService,
        },
      ],
    }).compile();

    controller = module.get<AuthController>(AuthController);
    authService = module.get<AuthService>(AuthService);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });

  describe('register', () => {
    it('should register a new user successfully', async () => {
      const registerDto = {
        username: 'testuser',
        email: 'test@example.com',
        password: 'password123',
        role: RoleEnum.Patient,
        full_name: 'Test User',
        phone_number: '1234567890',
      };
      const expectedResult = {
        id: 1,
        username: 'testuser',
        email: 'test@example.com',
      };
      mockAuthService.register.mockResolvedValue(expectedResult);

      const result = await controller.register(registerDto);

      expect(result).toEqual(expectedResult);
      expect(authService.register).toHaveBeenCalledWith(registerDto);
    });

    it('should throw ConflictException when user already exists', async () => {
      const registerDto = {
        username: 'existinguser',
        email: 'existing@example.com',
        password: 'password123',
        role: RoleEnum.Patient,
        full_name: 'Existing User',
        phone_number: '1234567890',
      };
      mockAuthService.register.mockRejectedValue(
        new ConflictException('User or Email already exists'),
      );

      await expect(controller.register(registerDto)).rejects.toThrow(
        ConflictException,
      );
    });
  });

  describe('login', () => {
    it('should login successfully and return access token with user_id and role', async () => {
      const loginDto = { username: 'testuser', password: 'password123' };
      const expectedResult = {
        access_token: 'jwt-token-here',
        token_type: 'Bearer',
        role: RoleEnum.Patient,
        user_id: 1,
      };
      mockAuthService.login.mockResolvedValue(expectedResult);

      const result = await controller.login(loginDto);

      expect(result).toEqual(expectedResult);
      expect(authService.login).toHaveBeenCalledWith(loginDto);
      expect(result.access_token).toBeDefined();
      expect(result.user_id).toBeDefined();
      expect(result.role).toBeDefined();
    });

    it('should throw UnauthorizedException when credentials are invalid', async () => {
      const loginDto = { username: 'wronguser', password: 'wrongpassword' };
      mockAuthService.login.mockRejectedValue(
        new UnauthorizedException('user or password is incorrect'),
      );

      await expect(controller.login(loginDto)).rejects.toThrow(
        UnauthorizedException,
      );
    });
  });
});
