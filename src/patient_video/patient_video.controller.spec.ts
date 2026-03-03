import { Test, TestingModule } from '@nestjs/testing';
import { PatientVideoController } from './patient_video.controller';
import { PatientVideoService } from './patient_video.service';

describe('PatientVideoController', () => {
  let controller: PatientVideoController;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [PatientVideoController],
      providers: [PatientVideoService],
    }).compile();

    controller = module.get<PatientVideoController>(PatientVideoController);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });
});
