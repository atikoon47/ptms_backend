import {
  Injectable,
  NotFoundException,
  ForbiddenException,
  BadRequestException,
} from '@nestjs/common';
import { CreatePlaningDto } from './dto/create-planing.dto';
import { UpdatePlaningDto } from './dto/update-planing.dto';
import { InjectRepository } from '@nestjs/typeorm';
import { DataSource, Repository } from 'typeorm';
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

  /**
   * สร้างแผนการรักษาพร้อม plan_items ภายใน transaction
   * เฉพาะ PT เท่านั้นที่เรียกได้ (controller จัดการ role guard)
   */
  async create(createPlaningDto: CreatePlaningDto, user_id: number) {
    // Role guard รับประกันว่า user เป็น PT เสมอ → ptProfile ไม่มีทาง null
    const ptProfile = await this.ptRepository.findOne({ where: { user_id } });
    const { plan_items, end_date, ...planData } = createPlaningDto;

    // Validate ว่า patient_id มีจริง
    const patientExists = await this.patientRepository.findOne({
      where: { id: createPlaningDto.patient_id },
    });
    if (!patientExists) {
      throw new NotFoundException('ไม่พบข้อมูลผู้ป่วยที่ระบุ');
    }

    // Validate end_date ต้องไม่เป็นวันในอดีต (treatment-plan-domain skill)
    const endDate = new Date(end_date);
    if (endDate <= new Date()) {
      throw new BadRequestException('end_date ต้องเป็นวันที่ในอนาคต');
    }

    // Validate ว่า pt_video ที่อ้างอิงมีอยู่จริง (pt_video เป็นคลังกลาง PT ทุกคนใช้ได้)
    if (plan_items?.length > 0) {
      for (const item of plan_items) {
        const ptVideo = await this.ptVideoRepository.findOne({
          where: { id: item.pt_video_id },
        });
        if (!ptVideo) {
          throw new NotFoundException(`ไม่พบวิดีโอท่าตัวอย่าง #${item.pt_video_id}`);
        }
      }
    }

    // ใช้ Transaction ครอบทั้งหมด — ถ้า plan_item ตัวใดตัวหนึ่ง fail จะ rollback ทั้งหมด
    const queryRunner = this.dataSource.createQueryRunner();
    await queryRunner.connect();
    await queryRunner.startTransaction();

    try {
      const newPlan = await queryRunner.manager.save(planing, {
        ...planData,
        pt_id: ptProfile!.id,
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

      // Return ข้อมูลครบพร้อม relations
      return this.planingRepository.findOne({
        where: { id: newPlan.id },
        relations: ['plan_items', 'plan_items.pt_video', 'pt', 'patient'],
      });
    } catch (err) {
      await queryRunner.rollbackTransaction();
      throw err;
    } finally {
      await queryRunner.release();
    }
  }

  /**
   * ดึงแผนการรักษาทั้งหมด
   * ถ้าเป็น Patient → filter เฉพาะ plan ของตัวเอง
   */
  async findAll(userId?: number, userRole?: string, page = 1, limit = 20) {
    const skip = (page - 1) * limit;

    // Patient เห็นเฉพาะ plan ของตัวเอง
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
      return { data, total, page, limit };
    }

    const [data, total] = await this.planingRepository.findAndCount({
      relations: ['plan_items', 'plan_items.pt_video', 'pt', 'patient'],
      take: limit,
      skip,
      order: { id: 'DESC' },
    });
    return { data, total, page, limit };
  }

  async findByPatientId(patientId: number, page = 1, limit = 20) {
    const skip = (page - 1) * limit;
    const [data, total] = await this.planingRepository.findAndCount({
      where: { patient_id: patientId },
      relations: ['plan_items', 'plan_items.pt_video', 'pt', 'patient'],
      take: limit,
      skip,
      order: { id: 'DESC' },
    });
    return { data, total, page, limit };
  }

  /**
   * ดึงแผนการรักษาตาม ID
   * Patient ดูได้เฉพาะ plan ของตัวเอง
   */
  async findOne(id: number, userId?: number, userRole?: string) {
    const plan = await this.planingRepository.findOne({
      where: { id },
      relations: ['plan_items', 'plan_items.pt_video', 'pt', 'patient'],
    });

    if (!plan) {
      throw new NotFoundException(`ไม่พบแผนการรักษา #${id}`);
    }

    // Patient ดูได้เฉพาะ plan ของตัวเอง
    if (userRole === RoleEnum.Patient) {
      const patientProfile = await this.patientRepository.findOne({
        where: { user_id: userId },
      });
      if (plan.patient_id !== patientProfile?.id) {
        throw new ForbiddenException('คุณดูได้เฉพาะแผนการรักษาของตัวเอง');
      }
    }

    return plan;
  }

  /**
   * แก้ไขแผนการรักษา — เฉพาะ PT เจ้าของเท่านั้น
   */
  async update(id: number, updatePlaningDto: UpdatePlaningDto, userId: number) {
    const plan = await this.planingRepository.findOne({ where: { id } });
    if (!plan) {
      throw new NotFoundException(`ไม่พบแผนการรักษา #${id}`);
    }

    // Ownership check — PT เจ้าของเท่านั้นที่แก้ได้
    const ptProfile = await this.ptRepository.findOne({ where: { user_id: userId } });
    if (plan.pt_id !== ptProfile?.id) {
      throw new ForbiddenException('แก้ได้เฉพาะแผนที่คุณสร้างเอง');
    }

    // แยก plan_items ออก เพราะ update ไม่ควรจัดการ nested items ตรงนี้
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    const { plan_items, ...updateData } = updatePlaningDto;

    await this.planingRepository.update(id, updateData);
    return this.planingRepository.findOne({
      where: { id },
      relations: ['plan_items', 'plan_items.pt_video', 'pt', 'patient'],
    });
  }

  /**
   * ลบแผนการรักษา — เฉพาะ PT เจ้าของเท่านั้น
   */
  async remove(id: number, userId: number) {
    const plan = await this.planingRepository.findOne({ where: { id } });
    if (!plan) {
      throw new NotFoundException(`ไม่พบแผนการรักษา #${id}`);
    }

    // Ownership check
    const ptProfile = await this.ptRepository.findOne({ where: { user_id: userId } });
    if (plan.pt_id !== ptProfile?.id) {
      throw new ForbiddenException('ลบได้เฉพาะแผนที่คุณสร้างเอง');
    }

    // ตรวจว่ามี patient_video ผูกอยู่กับ plan นี้ไหม (treatment-plan-domain skill)
    const dependentVideos = await this.patientVideoRepository.count({
      where: { planing_id: id },
    });
    if (dependentVideos > 0) {
      throw new BadRequestException(
        `ไม่สามารถลบได้ มีวิดีโอผู้ป่วย ${dependentVideos} รายการผูกอยู่กับแผนนี้`,
      );
    }

    return this.planingRepository.delete(id);
  }
}
