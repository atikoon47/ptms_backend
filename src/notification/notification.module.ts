import { Module } from '@nestjs/common';
import { HttpModule } from '@nestjs/axios';
import { TypeOrmModule } from '@nestjs/typeorm';
import { patient } from 'src/patient/entities/patient.entity';
import { NotificationService } from './notification.service';
import { LineMessagingProvider } from './providers/line-messaging.provider';
import { SmtpEmailProvider } from './providers/smtp-email.provider';

@Module({
  imports: [TypeOrmModule.forFeature([patient]), HttpModule],
  providers: [NotificationService, LineMessagingProvider, SmtpEmailProvider],
  exports: [NotificationService],
})
export class NotificationModule {}
