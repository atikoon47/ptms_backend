import { Module } from '@nestjs/common';
import { PlaningService } from './planing.service';
import { PlaningController } from './planing.controller';
import { TypeOrmModule } from '@nestjs/typeorm';
import { planing } from './entities/planing.entity';
import { PlanItem } from 'src/plan_item/entities/plan_item.entity';
import { pt } from 'src/pt/entities/pt.entity';

@Module({
  imports: [TypeOrmModule.forFeature([planing, PlanItem, pt])],
  controllers: [PlaningController],
  providers: [PlaningService],
})
export class PlaningModule {}
