import { Test, TestingModule } from '@nestjs/testing';
import { PtService } from './pt.service';

describe('PtService', () => {
  let service: PtService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [PtService],
    }).compile();

    service = module.get<PtService>(PtService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });
});
