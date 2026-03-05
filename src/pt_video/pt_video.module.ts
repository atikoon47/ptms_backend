import { Module } from '@nestjs/common';
import { PtVideoService } from './pt_video.service';
import { PtVideoController } from './pt_video.controller';
import { TypeOrmModule } from '@nestjs/typeorm';
import { PtVideo } from './entities/pt_video.entity';
import { pt } from 'src/pt/entities/pt.entity';
import { HttpModule } from '@nestjs/axios';

@Module({
  imports: [
    TypeOrmModule.forFeature([PtVideo, pt]),
    HttpModule,
  ],
  controllers: [PtVideoController],
  providers: [PtVideoService],
})
export class PtVideoModule {}
