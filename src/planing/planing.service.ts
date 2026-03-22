import { Injectable } from '@nestjs/common';
import { CreatePlaningDto } from './dto/create-planing.dto';
import { UpdatePlaningDto } from './dto/update-planing.dto';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { planing } from './entities/planing.entity';
import { pt } from 'src/pt/entities/pt.entity';
import { PlanItem } from 'src/plan_item/entities/plan_item.entity';

@Injectable()
export class PlaningService {
  constructor(
    @InjectRepository(planing)
    private planingRepository: Repository<planing>,
    @InjectRepository(pt)
    private readonly ptRepository: Repository<pt>,
    @InjectRepository(PlanItem)
    private readonly planItemRepository: Repository<PlanItem>,
  ) {}
  async create(createPlaningDto: CreatePlaningDto, user_id: number) {
    const ptProfile = await this.ptRepository.findOne({ where: { user_id } });
    const { plan_items, end_date, ...planData } = createPlaningDto;
    const newPlan = await this.planingRepository.save({
      ...planData,
      pt_id: ptProfile?.id,
      ...(end_date ? { end_date } : {}),
    });

    if (plan_items && plan_items.length > 0) {
      for (const item of plan_items) {
        await this.planItemRepository.save({
          ...item,
          planing_id: newPlan.id,
        });
      }
    }

    return newPlan;
  }

  async findAll() {
    return await this.planingRepository.find({
      relations: ['plan_items', 'plan_items.pt_video', 'pt', 'patient'],
    });
  }

  async findByPatientId(patientId: number) {
    return await this.planingRepository.find({
      where: { patient_id: patientId },
      relations: ['plan_items', 'plan_items.pt_video', 'pt', 'patient'],
    });
  }

  findOne(id: number) {
    return this.planingRepository.findOne({
      where: { id },
      relations: ['plan_items', 'plan_items.pt_video', 'pt', 'patient'],
    });
  }

  update(id: number, updatePlaningDto: UpdatePlaningDto) {
    return this.planingRepository.update(id, updatePlaningDto);
  }

  remove(id: number) {
    return this.planingRepository.delete(id);
  }
}
