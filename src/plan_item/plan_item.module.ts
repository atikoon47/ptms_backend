import { Module } from '@nestjs/common';
import { PlanItemService } from './plan_item.service';
import { PlanItemController } from './plan_item.controller';
import { TypeOrmModule } from '@nestjs/typeorm';
import { PlanItem } from './entities/plan_item.entity';

@Module({
  imports: [TypeOrmModule.forFeature([PlanItem])],
  controllers: [PlanItemController],
  providers: [PlanItemService],
})
export class PlanItemModule {}
