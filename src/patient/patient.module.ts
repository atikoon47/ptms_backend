import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { PatientService } from './patient.service';
import { PatientController } from './patient.controller';
import { patient } from './entities/patient.entity';
import { PatientVideo } from 'src/patient_video/entities/patient_video.entity';

@Module({
  imports: [TypeOrmModule.forFeature([patient, PatientVideo])],
  controllers: [PatientController],
  providers: [PatientService],
  exports: [PatientService],
})
export class PatientModule {}
