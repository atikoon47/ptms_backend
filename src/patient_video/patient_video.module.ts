import { Module } from '@nestjs/common';
import { PatientVideoService } from './patient_video.service';
import { PatientVideoController } from './patient_video.controller';
import { TypeOrmModule } from '@nestjs/typeorm';
import { PatientVideo } from './entities/patient_video.entity';
import { patient } from 'src/patient/entities/patient.entity';
import { planing } from 'src/planing/entities/planing.entity';

@Module({
  imports: [TypeOrmModule.forFeature([PatientVideo, patient, planing])],
  controllers: [PatientVideoController],
  providers: [PatientVideoService],
})
export class PatientVideoModule {}
