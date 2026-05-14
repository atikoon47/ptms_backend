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
import { RolesGuard, Roles } from 'src/auth/guards/roles.guard';
import { RoleEnum } from 'src/users/enums/role.enum';
import { ApiBearerAuth } from '@nestjs/swagger';

@Controller('planing')
@UseGuards(JwtAuthGuard, RolesGuard)
@ApiBearerAuth()
export class PlaningController {
  constructor(private readonly planingService: PlaningService) {}

  @Post()
  @Roles(RoleEnum.PT, RoleEnum.Admin)
  create(@Body() createPlaningDto: CreatePlaningDto, @Request() req) {
    const user_id = req.user.userId;
    return this.planingService.create(createPlaningDto, user_id);
  }

  @Get()
  findAll(@Query('patient_id') patientId?: number, @Request() req?) {
    if (patientId) {
      return this.planingService.findByPatientId(+patientId);
    }
    return this.planingService.findAll(req.user.userId, req.user.role);
  }

  @Get(':id')
  findOne(@Param('id') id: string, @Request() req) {
    return this.planingService.findOne(+id, req.user.userId, req.user.role);
  }

  @Patch(':id')
  @Roles(RoleEnum.PT, RoleEnum.Admin)
  update(
    @Param('id') id: string,
    @Body() updatePlaningDto: UpdatePlaningDto,
    @Request() req,
  ) {
    return this.planingService.update(+id, updatePlaningDto, req.user.userId);
  }

  @Delete(':id')
  @Roles(RoleEnum.PT, RoleEnum.Admin)
  remove(@Param('id') id: string, @Request() req) {
    return this.planingService.remove(+id, req.user.userId);
  }
}
