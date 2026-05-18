import {
  Injectable,
  NotFoundException,
  ForbiddenException,
} from '@nestjs/common';
import { CreatePlanItemDto } from './dto/create-plan_item.dto';
import { UpdatePlanItemDto } from './dto/update-plan_item.dto';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { PlanItem } from './entities/plan_item.entity';
import { PtVideo } from 'src/pt_video/entities/pt_video.entity';
import { planing } from 'src/planing/entities/planing.entity';
import { pt } from 'src/pt/entities/pt.entity';
import { RoleEnum } from 'src/users/enums/role.enum';

@Injectable()
export class PlanItemService {
  constructor(
    @InjectRepository(PlanItem)
    private planItemRepository: Repository<PlanItem>,
    @InjectRepository(PtVideo)
    private readonly ptVideoRepository: Repository<PtVideo>,
    @InjectRepository(planing)
    private readonly planingRepository: Repository<planing>,
    @InjectRepository(pt)
    private readonly ptRepository: Repository<pt>,
  ) {}

  /**
   * Verify the plan exists and the caller owns it (PT) or is Admin.
   */
  private async verifyPlanOwnership(
    planingId: number,
    userId: number,
    userRole: string,
  ): Promise<planing> {
    const plan = await this.planingRepository.findOne({
      where: { id: planingId },
    });
    if (!plan) {
      throw new NotFoundException(`Treatment plan #${planingId} not found`);
    }

    if (userRole !== RoleEnum.Admin) {
      const ptProfile = await this.ptRepository.findOne({
        where: { user_id: userId },
      });
      if (plan.pt_id !== ptProfile?.id) {
        throw new ForbiddenException(
          'You can only manage items in your own plans',
        );
      }
    }

    return plan;
  }

  /**
   * Verify the plan_item belongs to the specified planingId.
   */
  private assertItemBelongsToPlan(item: PlanItem, planingId: number): void {
    if (item.planing_id !== planingId) {
      throw new NotFoundException(
        `Plan item #${item.id} not found under plan #${planingId}`,
      );
    }
  }

  /**
   * Create a new plan item under the specified plan.
   * Validates plan ownership and pt_video existence.
   */
  async create(
    planingId: number,
    createPlanItemDto: CreatePlanItemDto,
    userId: number,
    userRole: string,
  ) {
    await this.verifyPlanOwnership(planingId, userId, userRole);

    // Validate pt_video exists
    const ptVideo = await this.ptVideoRepository.findOne({
      where: { id: createPlanItemDto.pt_video_id },
    });
    if (!ptVideo) {
      throw new NotFoundException(
        `PT video #${createPlanItemDto.pt_video_id} not found`,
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
   * Get all plan items for a given plan.
   */
  async findAll(planingId: number) {
    return this.planItemRepository.find({
      where: { planing_id: planingId },
      relations: ['pt_video'],
      order: { id: 'ASC' },
    });
  }

  /**
   * Get a single plan item. Validates it belongs to the specified plan.
   */
  async findOne(id: number, planingId: number) {
    const item = await this.planItemRepository.findOne({
      where: { id },
      relations: ['pt_video', 'planing'],
    });
    if (!item) {
      throw new NotFoundException(`Plan item #${id} not found`);
    }

    this.assertItemBelongsToPlan(item, planingId);
    return item;
  }

  /**
   * Update a plan item. Validates plan ownership and item-plan relationship.
   */
  async update(
    id: number,
    planingId: number,
    updatePlanItemDto: UpdatePlanItemDto,
    userId: number,
    userRole: string,
  ) {
    const item = await this.planItemRepository.findOne({ where: { id } });
    if (!item) {
      throw new NotFoundException(`Plan item #${id} not found`);
    }

    this.assertItemBelongsToPlan(item, planingId);
    await this.verifyPlanOwnership(planingId, userId, userRole);

    // Validate new pt_video_id if changed
    if (
      updatePlanItemDto.pt_video_id &&
      updatePlanItemDto.pt_video_id !== item.pt_video_id
    ) {
      const ptVideo = await this.ptVideoRepository.findOne({
        where: { id: updatePlanItemDto.pt_video_id },
      });
      if (!ptVideo) {
        throw new NotFoundException(
          `PT video #${updatePlanItemDto.pt_video_id} not found`,
        );
      }
    }

    await this.planItemRepository.update(id, updatePlanItemDto);
    return this.planItemRepository.findOne({
      where: { id },
      relations: ['pt_video'],
    });
  }

  /**
   * Delete a plan item. Validates plan ownership and item-plan relationship.
   */
  async remove(
    id: number,
    planingId: number,
    userId: number,
    userRole: string,
  ) {
    const item = await this.planItemRepository.findOne({ where: { id } });
    if (!item) {
      throw new NotFoundException(`Plan item #${id} not found`);
    }

    this.assertItemBelongsToPlan(item, planingId);
    await this.verifyPlanOwnership(planingId, userId, userRole);

    return this.planItemRepository.delete(id);
  }
}
