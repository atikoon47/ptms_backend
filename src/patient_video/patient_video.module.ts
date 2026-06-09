import { Module } from '@nestjs/common';
import { PatientVideoService } from './patient_video.service';
import { PatientVideoController } from './patient_video.controller';
import { TypeOrmModule } from '@nestjs/typeorm';
import { PatientVideo } from './entities/patient_video.entity';
import { patient } from 'src/patient/entities/patient.entity';
import { planing } from 'src/planing/entities/planing.entity';
import { PlanItem } from 'src/plan_item/entities/plan_item.entity';
import { PtVideo } from 'src/pt_video/entities/pt_video.entity';
import { HttpModule } from '@nestjs/axios';
import { pt } from 'src/pt/entities/pt.entity';
import { NotificationModule } from 'src/notification/notification.module';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      PatientVideo,
      patient,
      planing,
      PlanItem,
      PtVideo,
      pt,
    ]),
    HttpModule,
    NotificationModule,
  ],
  controllers: [PatientVideoController],
  providers: [PatientVideoService],
})
export class PatientVideoModule {}
