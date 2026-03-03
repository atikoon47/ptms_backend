import { Test, TestingModule } from '@nestjs/testing';
import { PtController } from './pt.controller';
import { PtService } from './pt.service';

describe('PtController', () => {
  let controller: PtController;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [PtController],
      providers: [PtService],
    }).compile();

    controller = module.get<PtController>(PtController);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });
});
