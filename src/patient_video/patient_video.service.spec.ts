import { Test, TestingModule } from '@nestjs/testing';
import { PatientVideoService } from './patient_video.service';

describe('PatientVideoService', () => {
  let service: PatientVideoService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [PatientVideoService],
    }).compile();

    service = module.get<PatientVideoService>(PatientVideoService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });
});
