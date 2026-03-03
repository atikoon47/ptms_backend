import { Test, TestingModule } from '@nestjs/testing';
import { PtVideoService } from './pt_video.service';

describe('PtVideoService', () => {
  let service: PtVideoService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [PtVideoService],
    }).compile();

    service = module.get<PtVideoService>(PtVideoService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });
});
