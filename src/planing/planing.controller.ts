import {
  Controller,
  Get,
  Post,
  Body,
  Patch,
  Param,
  Delete,
  UseGuards,
  Request,
  Query,
} from '@nestjs/common';
import { PlaningService } from './planing.service';
import { CreatePlaningDto } from './dto/create-planing.dto';
import { UpdatePlaningDto } from './dto/update-planing.dto';
import { JwtAuthGuard } from 'src/auth/guards/jwt-auth.guard';
import { ApiBearerAuth } from '@nestjs/swagger';

@Controller('planing')
export class PlaningController {
  constructor(private readonly planingService: PlaningService) {}

  @Post()
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  create(@Body() createPlaningDto: CreatePlaningDto, @Request() req) {
    const user_id = req.user.userId;
    return this.planingService.create(createPlaningDto, user_id);
  }

  @Get()
  findAll(@Query('patient_id') patientId?: number) {
    if (patientId) {
      return this.planingService.findByPatientId(+patientId);
    }
    return this.planingService.findAll();
  }

  @Get(':id')
  findOne(@Param('id') id: string) {
    return this.planingService.findOne(+id);
  }

  @Patch(':id')
  update(@Param('id') id: string, @Body() updatePlaningDto: UpdatePlaningDto) {
    return this.planingService.update(+id, updatePlaningDto);
  }

  @Delete(':id')
  remove(@Param('id') id: string) {
    return this.planingService.remove(+id);
  }
}
