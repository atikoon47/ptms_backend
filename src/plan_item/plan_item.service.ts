import { Injectable } from '@nestjs/common';
import { CreatePlanItemDto } from './dto/create-plan_item.dto';
import { UpdatePlanItemDto } from './dto/update-plan_item.dto';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { PlanItem } from './entities/plan_item.entity';


@Injectable()
export class PlanItemService {
  constructor(
    @InjectRepository(PlanItem)
    private planItemRepository: Repository<PlanItem>,
  ) {}
  create(createPlanItemDto: CreatePlanItemDto) {
    return 'This action adds a new planItem';
  }

  findAll() {
    return `This action returns all planItem`;
  }

  findOne(id: number) {
    return `This action returns a #${id} planItem`;
  }

  update(id: number, updatePlanItemDto: UpdatePlanItemDto) {
    return `This action updates a #${id} planItem`;
  }

  remove(id: number) {
    return `This action removes a #${id} planItem`;
  }
}
