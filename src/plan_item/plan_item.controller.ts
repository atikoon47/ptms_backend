import {
  Controller,
  Get,
  Post,
  Body,
  Patch,
  Param,
  Delete,
  UseGuards,
  ParseIntPipe,
} from '@nestjs/common';
import { PlanItemService } from './plan_item.service';
import { CreatePlanItemDto } from './dto/create-plan_item.dto';
import { UpdatePlanItemDto } from './dto/update-plan_item.dto';
import { JwtAuthGuard } from 'src/auth/guards/jwt-auth.guard';
import { RolesGuard, Roles } from 'src/auth/guards/roles.guard';
import { RoleEnum } from 'src/users/enums/role.enum';
import { ApiBearerAuth } from '@nestjs/swagger';

@Controller('planing/:planingId/plan-items')
@UseGuards(JwtAuthGuard, RolesGuard)
@ApiBearerAuth()
export class PlanItemController {
  constructor(private readonly planItemService: PlanItemService) {}

  @Post()
  @Roles(RoleEnum.PT, RoleEnum.Admin)
  create(
    @Param('planingId', ParseIntPipe) planingId: number,
    @Body() createPlanItemDto: CreatePlanItemDto,
  ) {
    return this.planItemService.create(planingId, createPlanItemDto);
  }

  @Get()
  findAll(@Param('planingId', ParseIntPipe) planingId: number) {
    return this.planItemService.findAll(planingId);
  }

  @Get(':id')
  findOne(@Param('id', ParseIntPipe) id: number) {
    return this.planItemService.findOne(id);
  }

  @Patch(':id')
  @Roles(RoleEnum.PT, RoleEnum.Admin)
  update(
    @Param('id', ParseIntPipe) id: number,
    @Body() updatePlanItemDto: UpdatePlanItemDto,
  ) {
    return this.planItemService.update(id, updatePlanItemDto);
  }

  @Delete(':id')
  @Roles(RoleEnum.PT, RoleEnum.Admin)
  remove(@Param('id', ParseIntPipe) id: number) {
    return this.planItemService.remove(id);
  }
}
