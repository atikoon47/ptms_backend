import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { ServeStaticModule } from '@nestjs/serve-static';
import { HttpModule } from '@nestjs/axios';
import { join } from 'path';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { UsersModule } from './users/users.module';
import { TypeOrmModule } from '@nestjs/typeorm';
import { pt } from './pt/entities/pt.entity';
import { PtModule } from './pt/pt.module';
import { PatientModule } from './patient/patient.module';
import { StaffModule } from './staff/staff.module';
import { patient } from './patient/entities/patient.entity';
import { staff } from './staff/entities/staff.entity';
import { user } from './users/entities/user.entity';
import { PtVideo } from './pt_video/entities/pt_video.entity';
import { planing } from './planing/entities/planing.entity';
import { PlanItem } from './plan_item/entities/plan_item.entity';
import { PatientVideo } from './patient_video/entities/patient_video.entity';
import { PtVideoModule } from './pt_video/pt_video.module';
import { PlaningModule } from './planing/planing.module';
import { PlanItemModule } from './plan_item/plan_item.module';
import { PatientVideoModule } from './patient_video/patient_video.module';
import { AuthModule } from './auth/auth.module';
import { DashboardModule } from './dashboard/dashboard.module';
import { NotificationModule } from './notification/notification.module';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    HttpModule, // Add HttpModule for HttpService
    ServeStaticModule.forRoot({
      rootPath: join(__dirname, '..', 'patient_uploads'),
      serveRoot: '/patient_uploads',
    }),
    ServeStaticModule.forRoot({
      rootPath: join(__dirname, '..', 'uploads'),
      serveRoot: '/uploads',
    }),
    TypeOrmModule.forRoot({
      type: 'postgres',
      port: Number(process.env.DB_PORT),
      username: process.env.DATABASE_USERNAME,
      password: process.env.DATABASE_PASSWORD,
      database: process.env.DB_NAME,
      entities: [
        user,
        pt,
        patient,
        staff,
        PtVideo,
        planing,
        PlanItem,
        PatientVideo,
      ],
      synchronize: false, // Tables already created via SQL - disable auto-sync
    }),
    UsersModule,
    PtModule,
    PatientModule,
    StaffModule,
    PtVideoModule,
    PlaningModule,
    PlanItemModule,
    PatientVideoModule,
    AuthModule,
    DashboardModule,
    NotificationModule,
  ],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}
