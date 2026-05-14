import { Injectable, NotFoundException } from '@nestjs/common';
import { CreatePlanItemDto } from './dto/create-plan_item.dto';
import { UpdatePlanItemDto } from './dto/update-plan_item.dto';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { PlanItem } from './entities/plan_item.entity';
import { PtVideo } from 'src/pt_video/entities/pt_video.entity';
import { planing } from 'src/planing/entities/planing.entity';

@Injectable()
export class PlanItemService {
  constructor(
    @InjectRepository(PlanItem)
    private planItemRepository: Repository<PlanItem>,
    @InjectRepository(PtVideo)
    private readonly ptVideoRepository: Repository<PtVideo>,
    @InjectRepository(planing)
    private readonly planingRepository: Repository<planing>,
  ) {}

  /**
   * สร้าง plan item ใหม่ภายใต้ planing ที่ระบุ
   * ตรวจสอบว่า planing และ pt_video มีจริงก่อน save
   */
  async create(planingId: number, createPlanItemDto: CreatePlanItemDto) {
    // Validate planing exists
    const plan = await this.planingRepository.findOne({
      where: { id: planingId },
    });
    if (!plan) {
      throw new NotFoundException(`ไม่พบแผนการรักษา #${planingId}`);
    }

    // Validate pt_video exists
    const ptVideo = await this.ptVideoRepository.findOne({
      where: { id: createPlanItemDto.pt_video_id },
    });
    if (!ptVideo) {
      throw new NotFoundException(
        `ไม่พบวิดีโอท่าตัวอย่าง #${createPlanItemDto.pt_video_id}`,
      );
    }

    const item = this.planItemRepository.create({
      ...createPlanItemDto,
      planing_id: planingId,
    });

    const saved = await this.planItemRepository.save(item);
    return this.planItemRepository.findOne({
      where: { id: saved.id },
      relations: ['pt_video'],
    });
  }

  /**
   * ดึง plan items ทั้งหมดของ planing ที่ระบุ
   */
  async findAll(planingId: number) {
    return this.planItemRepository.find({
      where: { planing_id: planingId },
      relations: ['pt_video'],
    });
  }

  async findOne(id: number) {
    const item = await this.planItemRepository.findOne({
      where: { id },
      relations: ['pt_video', 'planing'],
    });
    if (!item) {
      throw new NotFoundException(`ไม่พบรายการท่าออกกำลังกาย #${id}`);
    }
    return item;
  }

  async update(id: number, updatePlanItemDto: UpdatePlanItemDto) {
    const item = await this.planItemRepository.findOne({ where: { id } });
    if (!item) {
      throw new NotFoundException(`ไม่พบรายการท่าออกกำลังกาย #${id}`);
    }

    // ถ้าเปลี่ยน pt_video_id ต้อง validate ว่ามีจริง
    if (
      updatePlanItemDto.pt_video_id &&
      updatePlanItemDto.pt_video_id !== item.pt_video_id
    ) {
      const ptVideo = await this.ptVideoRepository.findOne({
        where: { id: updatePlanItemDto.pt_video_id },
      });
      if (!ptVideo) {
        throw new NotFoundException(
          `ไม่พบวิดีโอท่าตัวอย่าง #${updatePlanItemDto.pt_video_id}`,
        );
      }
    }

    await this.planItemRepository.update(id, updatePlanItemDto);
    return this.planItemRepository.findOne({
      where: { id },
      relations: ['pt_video'],
    });
  }

  async remove(id: number) {
    const item = await this.planItemRepository.findOne({ where: { id } });
    if (!item) {
      throw new NotFoundException(`ไม่พบรายการท่าออกกำลังกาย #${id}`);
    }
    return this.planItemRepository.delete(id);
  }
}
