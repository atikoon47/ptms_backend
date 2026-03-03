import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { PtService } from './pt.service';
import { PtController } from './pt.controller';
import { pt } from './entities/pt.entity';

@Module({
  imports: [TypeOrmModule.forFeature([pt])],
  controllers: [PtController],
  providers: [PtService],
  exports: [PtService],
})
export class PtModule {}
