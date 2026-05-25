import { ExecutionContext } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { RoleEnum } from 'src/users/enums/role.enum';
import { RolesGuard } from './roles.guard';

describe('RolesGuard', () => {
  let guard: RolesGuard;

  const mockReflector = {
    getAllAndOverride: jest.fn(),
  };

  const createContext = (user?: { role?: RoleEnum }): ExecutionContext =>
    ({
      getHandler: jest.fn(),
      getClass: jest.fn(),
      switchToHttp: () => ({
        getRequest: () => ({ user }),
      }),
    }) as unknown as ExecutionContext;

  beforeEach(() => {
    guard = new RolesGuard(mockReflector as unknown as Reflector);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  it('allows access when no roles metadata is defined', () => {
    mockReflector.getAllAndOverride.mockReturnValue(undefined);

    const result = guard.canActivate(createContext({ role: RoleEnum.Patient }));

    expect(result).toBe(true);
  });

  it('allows access when the user role matches', () => {
    mockReflector.getAllAndOverride.mockReturnValue([RoleEnum.PT]);

    const result = guard.canActivate(createContext({ role: RoleEnum.PT }));

    expect(result).toBe(true);
  });

  it('allows access when one of multiple roles matches', () => {
    mockReflector.getAllAndOverride.mockReturnValue([
      RoleEnum.PT,
      RoleEnum.Admin,
    ]);

    const result = guard.canActivate(createContext({ role: RoleEnum.Admin }));

    expect(result).toBe(true);
  });

  it('denies access when the user role does not match', () => {
    mockReflector.getAllAndOverride.mockReturnValue([
      RoleEnum.PT,
      RoleEnum.Admin,
    ]);

    const result = guard.canActivate(createContext({ role: RoleEnum.Patient }));

    expect(result).toBe(false);
  });

  it('denies access when user is missing', () => {
    mockReflector.getAllAndOverride.mockReturnValue([RoleEnum.PT]);

    const result = guard.canActivate(createContext(undefined));

    expect(result).toBe(false);
  });
});
