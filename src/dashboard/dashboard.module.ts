import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { DashboardController } from './controllers/dashboard.controller';
import { DashboardService } from './services/dashboard.service';
import { PatientVideo } from 'src/patient_video/entities/patient_video.entity';
import { patient } from 'src/patient/entities/patient.entity';
import { planing } from 'src/planing/entities/planing.entity';
import { pt } from 'src/pt/entities/pt.entity';
import { AuthModule } from 'src/auth/auth.module';

@Module({
  imports: [
    AuthModule,
    TypeOrmModule.forFeature([PatientVideo, patient, planing, pt]),
  ],
  controllers: [DashboardController],
  providers: [DashboardService],
  exports: [DashboardService],
})
export class DashboardModule {}
