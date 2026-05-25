import { JwtStrategy } from './jwt.strategy';

describe('JwtStrategy', () => {
  let strategy: JwtStrategy;

  beforeEach(() => {
    process.env.JWT_SECRET = 'test-secret';
    strategy = new JwtStrategy();
  });

  afterEach(() => {
    delete process.env.JWT_SECRET;
  });

  it('should be defined', () => {
    expect(strategy).toBeDefined();
  });

  it('maps JWT payload to the expected request user shape', async () => {
    const payload = {
      sub: 42,
      username: 'pt-user',
      role: 'PT',
    };

    const result = await strategy.validate(payload);

    expect(result).toEqual({
      userId: 42,
      username: 'pt-user',
      role: 'PT',
    });
  });
});
