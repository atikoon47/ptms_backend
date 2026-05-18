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
  Request,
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
    @Request() req,
  ) {
    return this.planItemService.create(
      planingId,
      createPlanItemDto,
      req.user.userId,
      req.user.role,
    );
  }

  @Get()
  findAll(@Param('planingId', ParseIntPipe) planingId: number) {
    return this.planItemService.findAll(planingId);
  }

  @Get(':id')
  findOne(
    @Param('planingId', ParseIntPipe) planingId: number,
    @Param('id', ParseIntPipe) id: number,
  ) {
    return this.planItemService.findOne(id, planingId);
  }

  @Patch(':id')
  @Roles(RoleEnum.PT, RoleEnum.Admin)
  update(
    @Param('planingId', ParseIntPipe) planingId: number,
    @Param('id', ParseIntPipe) id: number,
    @Body() updatePlanItemDto: UpdatePlanItemDto,
    @Request() req,
  ) {
    return this.planItemService.update(
      id,
      planingId,
      updatePlanItemDto,
      req.user.userId,
      req.user.role,
    );
  }

  @Delete(':id')
  @Roles(RoleEnum.PT, RoleEnum.Admin)
  remove(
    @Param('planingId', ParseIntPipe) planingId: number,
    @Param('id', ParseIntPipe) id: number,
    @Request() req,
  ) {
    return this.planItemService.remove(
      id,
      planingId,
      req.user.userId,
      req.user.role,
    );
  }
}
