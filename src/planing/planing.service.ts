import {
  Injectable,
  NotFoundException,
  ForbiddenException,
  BadRequestException,
} from '@nestjs/common';
import { CreatePlaningDto } from './dto/create-planing.dto';
import { UpdatePlaningDto } from './dto/update-planing.dto';
import { InjectRepository } from '@nestjs/typeorm';
import { DataSource, In, Repository } from 'typeorm';
import { planing } from './entities/planing.entity';
import { pt } from 'src/pt/entities/pt.entity';
import { PlanItem } from 'src/plan_item/entities/plan_item.entity';
import { patient } from 'src/patient/entities/patient.entity';
import { PtVideo } from 'src/pt_video/entities/pt_video.entity';
import { PatientVideo } from 'src/patient_video/entities/patient_video.entity';
import { RoleEnum } from 'src/users/enums/role.enum';

@Injectable()
export class PlaningService {
  constructor(
    @InjectRepository(planing)
    private planingRepository: Repository<planing>,
    @InjectRepository(pt)
    private readonly ptRepository: Repository<pt>,
    @InjectRepository(PlanItem)
    private readonly planItemRepository: Repository<PlanItem>,
    @InjectRepository(patient)
    private readonly patientRepository: Repository<patient>,
    @InjectRepository(PtVideo)
    private readonly ptVideoRepository: Repository<PtVideo>,
    @InjectRepository(PatientVideo)
    private readonly patientVideoRepository: Repository<PatientVideo>,
    private readonly dataSource: DataSource,
  ) {}

  private sortPlanItems<T extends { plan_items?: PlanItem[] }>(plan: T): T {
    if (plan.plan_items?.length) {
      plan.plan_items = [...plan.plan_items].sort((a, b) => a.id - b.id);
    }
    return plan;
  }

  private sortPlanItemsInList<T extends { plan_items?: PlanItem[] }>(
    plans: T[],
  ): T[] {
    return plans.map((plan) => this.sortPlanItems(plan));
  }

  /**
   * Create a treatment plan with plan_items inside a transaction.
   * Only PT can create (controller handles role guard).
   * Admin is allowed by guard but will get a clear error since they have no PT profile.
   */
  async create(createPlaningDto: CreatePlaningDto, userId: number) {
    const ptProfile = await this.ptRepository.findOne({
      where: { user_id: userId },
    });
    if (!ptProfile) {
      throw new ForbiddenException(
        'Only users with a PT profile can create treatment plans',
      );
    }

    const { plan_items, end_date, ...planData } = createPlaningDto;

    // Validate patient exists
    const patientExists = await this.patientRepository.findOne({
      where: { id: createPlaningDto.patient_id },
    });
    if (!patientExists) {
      throw new NotFoundException('Patient not found');
    }

    // Validate end_date must be in the future
    const endDate = new Date(end_date);
    if (endDate <= new Date()) {
      throw new BadRequestException('end_date must be a future date');
    }

    // Batch validate pt_video IDs (single query instead of N+1 loop)
    if (plan_items?.length > 0) {
      const videoIds = plan_items.map((item) => item.pt_video_id);
      const uniqueIds = [...new Set(videoIds)];
      const foundVideos = await this.ptVideoRepository.find({
        where: { id: In(uniqueIds) },
      });
      if (foundVideos.length !== uniqueIds.length) {
        const foundIds = new Set(foundVideos.map((v) => v.id));
        const missing = uniqueIds.filter((id) => !foundIds.has(id));
        throw new NotFoundException(
          `PT video not found: #${missing.join(', #')}`,
        );
      }
    }

    // Wrap in transaction — if any plan_item fails, rollback everything
    const queryRunner = this.dataSource.createQueryRunner();
    await queryRunner.connect();
    await queryRunner.startTransaction();

    try {
      const newPlan = await queryRunner.manager.save(planing, {
        ...planData,
        pt_id: ptProfile.id,
        status: 'ACTIVE',
        end_date: new Date(end_date),
      } as Partial<planing>);

      if (plan_items?.length > 0) {
        const items = plan_items.map((item) => ({
          ...item,
          planing_id: newPlan.id,
        }));
        await queryRunner.manager.save(PlanItem, items);
      }

      await queryRunner.commitTransaction();

      const createdPlan = await this.planingRepository.findOne({
        where: { id: newPlan.id },
        relations: ['plan_items', 'plan_items.pt_video', 'pt', 'patient'],
      });
      return createdPlan ? this.sortPlanItems(createdPlan) : createdPlan;
    } catch (err) {
      await queryRunner.rollbackTransaction();
      throw err;
    } finally {
      await queryRunner.release();
    }
  }

  /**
   * Get all treatment plans with pagination.
   * Patient sees only their own plans.
   * PT/Admin sees all.
   */
  async findAll(userId?: number, userRole?: string, page = 1, limit = 20) {
    const skip = (page - 1) * limit;

    if (userRole === RoleEnum.Patient) {
      const patientProfile = await this.patientRepository.findOne({
        where: { user_id: userId },
      });
      if (!patientProfile) return { data: [], total: 0, page, limit };

      const [data, total] = await this.planingRepository.findAndCount({
        where: { patient_id: patientProfile.id },
        relations: ['plan_items', 'plan_items.pt_video', 'pt', 'patient'],
        take: limit,
        skip,
        order: { id: 'DESC' },
      });
      return { data: this.sortPlanItemsInList(data), total, page, limit };
    }

    if (userRole === RoleEnum.PT) {
      const ptProfile = await this.ptRepository.findOne({
        where: { user_id: userId },
      });
      if (!ptProfile) {
        throw new ForbiddenException(
          'Only users with a PT profile can view PT plans',
        );
      }

      const [data, total] = await this.planingRepository.findAndCount({
        where: { pt_id: ptProfile.id },
        relations: ['plan_items', 'plan_items.pt_video', 'pt', 'patient'],
        take: limit,
        skip,
        order: { id: 'DESC' },
      });
      return { data: this.sortPlanItemsInList(data), total, page, limit };
    }

    const [data, total] = await this.planingRepository.findAndCount({
      relations: ['plan_items', 'plan_items.pt_video', 'pt', 'patient'],
      take: limit,
      skip,
      order: { id: 'DESC' },
    });
    return { data: this.sortPlanItemsInList(data), total, page, limit };
  }

  /**
   * Get plans by patient_id with role-based access control.
   * Patient can only query their own patient_id.
   * PT/Admin can query any patient_id.
   */
  async findByPatientId(
    patientId: number,
    userId: number,
    userRole: string,
    page = 1,
    limit = 20,
  ) {
    // Patient can only see their own plans
    if (userRole === RoleEnum.Patient) {
      const patientProfile = await this.patientRepository.findOne({
        where: { user_id: userId },
      });
      if (!patientProfile || patientProfile.id !== patientId) {
        throw new ForbiddenException('You can only view your own plans');
      }
    }

    const skip = (page - 1) * limit;
    const [data, total] = await this.planingRepository.findAndCount({
      where: { patient_id: patientId },
      relations: ['plan_items', 'plan_items.pt_video', 'pt', 'patient'],
      take: limit,
      skip,
      order: { id: 'DESC' },
    });
    return { data: this.sortPlanItemsInList(data), total, page, limit };
  }

  /**
   * Get a single treatment plan by ID.
   * Patient can only view their own plan.
   */
  async findOne(id: number, userId?: number, userRole?: string) {
    const plan = await this.planingRepository.findOne({
      where: { id },
      relations: ['plan_items', 'plan_items.pt_video', 'pt', 'patient'],
    });

    if (!plan) {
      throw new NotFoundException(`Treatment plan #${id} not found`);
    }

    if (userRole === RoleEnum.Patient) {
      const patientProfile = await this.patientRepository.findOne({
        where: { user_id: userId },
      });
      if (plan.patient_id !== patientProfile?.id) {
        throw new ForbiddenException('You can only view your own plans');
      }
    }

    return this.sortPlanItems(plan);
  }

  /**
   * Update a treatment plan.
   * PT owner only. Admin can update any plan.
   */
  async update(
    id: number,
    updatePlaningDto: UpdatePlaningDto,
    userId: number,
    userRole: string,
  ) {
    const plan = await this.planingRepository.findOne({ where: { id } });
    if (!plan) {
      throw new NotFoundException(`Treatment plan #${id} not found`);
    }

    // Admin can update any plan, PT must own it
    if (userRole !== RoleEnum.Admin) {
      const ptProfile = await this.ptRepository.findOne({
        where: { user_id: userId },
      });
      if (plan.pt_id !== ptProfile?.id) {
        throw new ForbiddenException(
          'You can only update plans you created',
        );
      }
    }

    // Strip plan_items — nested items should be managed via plan-items endpoint
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    const { plan_items, ...updateData } = updatePlaningDto;

    await this.planingRepository.update(id, updateData);
    const updatedPlan = await this.planingRepository.findOne({
      where: { id },
      relations: ['plan_items', 'plan_items.pt_video', 'pt', 'patient'],
    });
    return updatedPlan ? this.sortPlanItems(updatedPlan) : updatedPlan;
  }

  /**
   * Delete a treatment plan.
   * PT owner only. Admin can delete any plan.
   * Cannot delete if patient videos are linked.
   */
  async remove(id: number, userId: number, userRole: string) {
    const plan = await this.planingRepository.findOne({ where: { id } });
    if (!plan) {
      throw new NotFoundException(`Treatment plan #${id} not found`);
    }

    // Admin can delete any plan, PT must own it
    if (userRole !== RoleEnum.Admin) {
      const ptProfile = await this.ptRepository.findOne({
        where: { user_id: userId },
      });
      if (plan.pt_id !== ptProfile?.id) {
        throw new ForbiddenException(
          'You can only delete plans you created',
        );
      }
    }

    // Check dependent patient videos before deletion
    const dependentVideos = await this.patientVideoRepository.count({
      where: { planing_id: id },
    });
    if (dependentVideos > 0) {
      throw new BadRequestException(
        `Cannot delete: ${dependentVideos} patient video(s) linked to this plan`,
      );
    }

    return this.planingRepository.delete(id);
  }
}
