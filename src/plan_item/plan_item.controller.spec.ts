import { Test, TestingModule } from '@nestjs/testing';
import { PlanItemController } from './plan_item.controller';
import { PlanItemService } from './plan_item.service';

describe('PlanItemController', () => {
  let controller: PlanItemController;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [PlanItemController],
      providers: [PlanItemService],
    }).compile();

    controller = module.get<PlanItemController>(PlanItemController);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });
});
