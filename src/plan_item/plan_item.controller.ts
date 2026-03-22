import {
  Controller,
  Get,
  Post,
  Body,
  Patch,
  Param,
  Delete,
} from '@nestjs/common';
import { PlanItemService } from './plan_item.service';
import { CreatePlanItemDto } from './dto/create-plan_item.dto';
import { UpdatePlanItemDto } from './dto/update-plan_item.dto';

@Controller('plan-item')
export class PlanItemController {
  constructor(private readonly planItemService: PlanItemService) {}

  @Post()
  create(@Body() createPlanItemDto: CreatePlanItemDto) {
    return this.planItemService.create(createPlanItemDto);
  }

  @Get()
  findAll() {
    return this.planItemService.findAll();
  }

  @Get(':id')
  findOne(@Param('id') id: string) {
    return this.planItemService.findOne(+id);
  }

  @Patch(':id')
  update(
    @Param('id') id: string,
    @Body() updatePlanItemDto: UpdatePlanItemDto,
  ) {
    return this.planItemService.update(+id, updatePlanItemDto);
  }

  @Delete(':id')
  remove(@Param('id') id: string) {
    return this.planItemService.remove(+id);
  }
}
