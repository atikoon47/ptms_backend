import { Module } from '@nestjs/common';
import { PlanItemService } from './plan_item.service';
import { PlanItemController } from './plan_item.controller';
import { TypeOrmModule } from '@nestjs/typeorm';
import { PlanItem } from './entities/plan_item.entity';
import { PtVideo } from 'src/pt_video/entities/pt_video.entity';
import { planing } from 'src/planing/entities/planing.entity';
import { pt } from 'src/pt/entities/pt.entity';

@Module({
  imports: [TypeOrmModule.forFeature([PlanItem, PtVideo, planing, pt])],
  controllers: [PlanItemController],
  providers: [PlanItemService],
  exports: [PlanItemService],
})
export class PlanItemModule {}
