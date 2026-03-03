import { Test, TestingModule } from '@nestjs/testing';
import { PtVideoController } from './pt_video.controller';
import { PtVideoService } from './pt_video.service';

describe('PtVideoController', () => {
  let controller: PtVideoController;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [PtVideoController],
      providers: [PtVideoService],
    }).compile();

    controller = module.get<PtVideoController>(PtVideoController);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });
});
