import { Test, TestingModule } from '@nestjs/testing';
import { PlanItemService } from './plan_item.service';

describe('PlanItemService', () => {
  let service: PlanItemService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [PlanItemService],
    }).compile();

    service = module.get<PlanItemService>(PlanItemService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });
});
