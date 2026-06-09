import { Module } from '@nestjs/common';
import { PlaningService } from './planing.service';
import { PlaningController } from './planing.controller';
import { TypeOrmModule } from '@nestjs/typeorm';
import { planing } from './entities/planing.entity';
import { PlanItem } from 'src/plan_item/entities/plan_item.entity';
import { pt } from 'src/pt/entities/pt.entity';
import { patient } from 'src/patient/entities/patient.entity';
import { PtVideo } from 'src/pt_video/entities/pt_video.entity';
import { PatientVideo } from 'src/patient_video/entities/patient_video.entity';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      planing,
      PlanItem,
      pt,
      patient,
      PtVideo,
      PatientVideo,
    ]),
  ],
  controllers: [PlaningController],
  providers: [PlaningService],
  exports: [PlaningService],
})
export class PlaningModule {}
