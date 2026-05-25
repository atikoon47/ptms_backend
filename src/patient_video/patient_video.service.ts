import { HttpService } from '@nestjs/axios';
import { Injectable, Logger, BadRequestException, ForbiddenException, NotFoundException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { InjectRepository } from '@nestjs/typeorm';
import FormData from 'form-data';
import * as fs from 'fs';
import { RoleEnum } from 'src/users/enums/role.enum';
import { FindOptionsWhere, Repository } from 'typeorm';
import { CreatePatientVideoDto } from './dto/create-patient_video.dto';
import { FindPatientVideoQueryDto } from './dto/find-patient_video-query.dto';
import { UpdatePatientVideoDto } from './dto/update-patient_video.dto';
import { PatientVideo } from './entities/patient_video.entity';
import { body_part_type } from 'src/enum/body_part_type.enum';
import { patient } from 'src/patient/entities/patient.entity';
import { PlanItem } from 'src/plan_item/entities/plan_item.entity';
import { planing } from 'src/planing/entities/planing.entity';
import { pt } from 'src/pt/entities/pt.entity';
import { PtVideo } from 'src/pt_video/entities/pt_video.entity';

interface CriteriaScores {
  form_accuracy?: number;
  smoothness?: number;
  balance?: number;
  consistency?: number;
  qom_score?: number;
  alignment?: number;
  issues?: string[];
}

interface AiAnalysisResult {
  ai_score?: number;
  criteria_scores?: CriteriaScores;
  angle_landmark?: unknown;
  analyzed_at?: string;
  compensation_events?: unknown;
  error?: string;
}

interface VideoCreateContext {
  planingId?: number;
  planItemId?: number;
  ptId?: number;
  targetRom: number | null;
}

@Injectable()
export class PatientVideoService {
  private readonly logger = new Logger(PatientVideoService.name);

  constructor(
    @InjectRepository(PatientVideo)
    private patientVideoRepository: Repository<PatientVideo>,
    @InjectRepository(patient)
    private patientRepository: Repository<patient>,
    @InjectRepository(planing)
    private planingRepository: Repository<planing>,
    @InjectRepository(PlanItem)
    private planItemRepository: Repository<PlanItem>,
    @InjectRepository(PtVideo)
    private ptVideoRepository: Repository<PtVideo>,
    @InjectRepository(pt)
    private ptRepository: Repository<pt>,
    private httpService: HttpService,
    private configService: ConfigService,
  ) {}

  async create(
    createPatientVideoDto: CreatePatientVideoDto,
    userId: number,
    videoUrl: string,
    userRole: string = RoleEnum.Patient,
  ) {
    if (userRole !== RoleEnum.Patient) {
      throw new ForbiddenException('Only patients can upload patient videos');
    }

    const patientProfile = await this.getPatientProfileByUserId(userId);
    const context = await this.buildVideoCreateContext(
      createPatientVideoDto,
      patientProfile.id,
    );

    const patientVideo = await this.patientVideoRepository.save(
      this.patientVideoRepository.create({
        ...createPatientVideoDto,
        patient_id: patientProfile.id,
        pt_id: context.ptId,
        planing_id: context.planingId,
        plan_item_id: context.planItemId,
        video_url: videoUrl,
      }),
    );

    this.queueBackgroundAnalysis(
      patientVideo.id,
      createPatientVideoDto,
      videoUrl,
      context.targetRom,
    );

    return this.findVideoOrThrow(patientVideo.id);
  }

  async findAll(query: FindPatientVideoQueryDto, userId: number, userRole: string) {
    const where = await this.buildFindAllWhere(query, userId, userRole);
    const videos = await this.patientVideoRepository.find({
      where,
      order: { upload_date: 'DESC' },
    });

    return videos.map((video) => this.normalizeVideo(video));
  }

  async findOne(id: number, userId: number, userRole: string) {
    const video = await this.findVideoOrThrow(id);
    await this.assertCanReadVideo(video, userId, userRole);
    return this.normalizeVideo(video);
  }

  async progressVideo(planItemId: number, userId: number, userRole: string) {
    await this.assertCanAccessProgress(planItemId, userId, userRole);

    return this.patientVideoRepository
      .createQueryBuilder('patient_video')
      .select('DATE(patient_video.analyzed_at) AS analyze_date')
      .addSelect('ROUND(AVG(patient_video.ai_score))::int', 'progress')
      .where('patient_video.plan_item_id = :planItemId', { planItemId })
      .groupBy('DATE(patient_video.analyzed_at)')
      .orderBy('analyze_date')
      .getRawMany();
  }

  async update(id: number, updatePatientVideoDto: UpdatePatientVideoDto, userId: number, userRole: string) {
    const video = await this.findVideoOrThrow(id);
    await this.assertCanModifyVideo(video, userId, userRole);
    return this.patientVideoRepository.update(id, updatePatientVideoDto);
  }

  async reanalyze(id: number, userId: number, userRole: string) {
    const video = await this.findVideoOrThrow(id);
    await this.assertCanReanalyzeVideo(video, userId, userRole);

    const mockScore = Math.floor(Math.random() * 30) + 65;
    const mockAngleLandmark = {
      body_part: video.body_part,
      max_angle: Math.floor(Math.random() * 30) + 100,
      min_angle: Math.floor(Math.random() * 20) + 10,
      rom: Math.floor(Math.random() * 40) + 80,
      total_frames_analyzed: Math.floor(Math.random() * 100) + 150,
    };

    const mockCriteriaScores: CriteriaScores = {
      form_accuracy: mockScore,
      smoothness: Math.floor(Math.random() * 20) + 75,
      balance: Math.floor(Math.random() * 15) + 80,
      consistency: Math.floor(Math.random() * 10) + 85,
    };

    await this.patientVideoRepository.update(id, {
      ai_score: mockScore,
      angle_landmark: mockAngleLandmark as never,
      analyzed_at: new Date(),
      criteria_scores: mockCriteriaScores as never,
    });

    const updatedVideo = await this.findVideoOrThrow(id);
    return this.normalizeVideo(updatedVideo);
  }

  async ptReview(id: number, userId: number, ptScore: number, ptReview: string) {
    const ptProfile = await this.getPtProfileByUserId(userId);
    const video = await this.findVideoOrThrow(id);

    if (video.pt_id !== null && video.pt_id !== ptProfile.id) {
      throw new ForbiddenException('Not your patient');
    }

    await this.patientVideoRepository.update(id, {
      pt_score: ptScore,
      pt_review: ptReview,
      reviewed_at: new Date(),
    });

    const updatedVideo = await this.findVideoOrThrow(id);
    return this.normalizeVideo(updatedVideo);
  }

  async remove(id: number, userId: number, userRole: string) {
    const video = await this.findVideoOrThrow(id);
    await this.assertCanModifyVideo(video, userId, userRole);
    return this.patientVideoRepository.delete(id);
  }

  private async buildFindAllWhere(
    query: FindPatientVideoQueryDto,
    userId: number,
    userRole: string,
  ): Promise<FindOptionsWhere<PatientVideo>> {
    if (userRole === RoleEnum.Admin) {
      return this.buildWhereFromQuery(query);
    }

    if (userRole === RoleEnum.Patient) {
      const patientProfile = await this.getPatientProfileByUserId(userId);
      if (query.pt_id !== undefined) {
        throw new ForbiddenException('Patients cannot filter by PT');
      }
      if (
        query.patient_id !== undefined &&
        query.patient_id !== patientProfile.id
      ) {
        throw new ForbiddenException('Patients can only access their own videos');
      }

      return { patient_id: patientProfile.id };
    }

    if (userRole === RoleEnum.PT) {
      const ptProfile = await this.getPtProfileByUserId(userId);
      if (query.pt_id !== undefined && query.pt_id !== ptProfile.id) {
        throw new ForbiddenException('PT can only access their assigned videos');
      }

      const where: FindOptionsWhere<PatientVideo> = {
        pt_id: ptProfile.id,
      };
      if (query.patient_id !== undefined) {
        where.patient_id = query.patient_id;
      }
      return where;
    }

    throw new ForbiddenException('Role is not allowed to access patient videos');
  }

  private buildWhereFromQuery(query: FindPatientVideoQueryDto): FindOptionsWhere<PatientVideo> {
    const where: FindOptionsWhere<PatientVideo> = {};
    if (query.patient_id !== undefined) {
      where.patient_id = query.patient_id;
    }
    if (query.pt_id !== undefined) {
      where.pt_id = query.pt_id;
    }
    return where;
  }

  private async buildVideoCreateContext(
    createPatientVideoDto: CreatePatientVideoDto,
    patientId: number,
  ): Promise<VideoCreateContext> {
    let selectedPlan: planing | null = null;
    let selectedPlanItem: PlanItem | null = null;
    let targetRom: number | null = null;

    if (createPatientVideoDto.planing_id !== undefined) {
      selectedPlan = await this.planingRepository.findOne({
        where: { id: createPatientVideoDto.planing_id },
      });

      if (!selectedPlan) {
        throw new NotFoundException('Planing not found');
      }

      if (selectedPlan.patient_id !== patientId) {
        throw new ForbiddenException('Planing does not belong to this patient');
      }
    }

    if (createPatientVideoDto.plan_item_id !== undefined) {
      selectedPlanItem = await this.planItemRepository.findOne({
        where: { id: createPatientVideoDto.plan_item_id },
      });

      if (!selectedPlanItem) {
        throw new NotFoundException('Plan item not found');
      }

      if (
        selectedPlan &&
        selectedPlanItem.planing_id !== selectedPlan.id
      ) {
        throw new BadRequestException(
          'plan_item_id does not belong to the provided planing_id',
        );
      }

      if (selectedPlanItem.body_part !== createPatientVideoDto.body_part) {
        throw new BadRequestException(
          'body_part does not match the specified plan item',
        );
      }

      selectedPlan =
        selectedPlan ??
        (await this.planingRepository.findOne({
          where: { id: selectedPlanItem.planing_id },
        }));

      if (!selectedPlan) {
        throw new NotFoundException('Planing not found');
      }

      if (selectedPlan.patient_id !== patientId) {
        throw new ForbiddenException('Plan item does not belong to this patient');
      }

      if (selectedPlanItem.pt_video_id) {
        const ptVideo = await this.ptVideoRepository.findOne({
          where: { id: selectedPlanItem.pt_video_id },
        });
        targetRom = ptVideo?.target_angle ? Number(ptVideo.target_angle) : null;
      }
    }

    if (!selectedPlanItem && selectedPlan) {
      selectedPlanItem = await this.planItemRepository.findOne({
        where: {
          planing_id: selectedPlan.id,
          body_part: createPatientVideoDto.body_part as body_part_type,
        },
      });

      if (selectedPlanItem?.pt_video_id) {
        const ptVideo = await this.ptVideoRepository.findOne({
          where: { id: selectedPlanItem.pt_video_id },
        });
        targetRom = ptVideo?.target_angle ? Number(ptVideo.target_angle) : null;
      }
    }

    return {
      planingId: selectedPlan?.id,
      planItemId: createPatientVideoDto.plan_item_id ?? selectedPlanItem?.id,
      ptId: selectedPlan?.pt_id,
      targetRom,
    };
  }

  private queueBackgroundAnalysis(
    patientVideoId: number,
    createPatientVideoDto: CreatePatientVideoDto,
    videoUrl: string,
    targetRom: number | null,
  ) {
    const aiServiceUrl =
      this.configService.get<string>('AI_SERVICE_URL') || 'http://localhost:8000';
    const aiVideoPath = this.toAiVideoPath(videoUrl);

    setImmediate(async () => {
      try {
        const formData = new FormData();
        formData.append('file', fs.createReadStream(aiVideoPath));
        formData.append('body_part', createPatientVideoDto.body_part);
        if (targetRom !== null && targetRom !== undefined) {
          formData.append('target_rom', targetRom.toString());
        }

        const aiResult = await this.httpService.axiosRef.post<AiAnalysisResult>(
          `${aiServiceUrl}/analyze`,
          formData,
          {
            headers: formData.getHeaders(),
            timeout: 120000,
          },
        );

        if (aiResult.data.error) {
          this.logger.warn(
            `AI analysis returned an error for patient video ${patientVideoId}: ${aiResult.data.error}`,
          );
          return;
        }

        await this.patientVideoRepository.update(
          patientVideoId,
          this.buildAiUpdateData(aiResult.data),
        );
      } catch (error) {
        const message = error instanceof Error ? error.message : 'Unknown error';
        this.logger.error(
          `Background AI analysis failed for patient video ${patientVideoId}: ${message}`,
        );
      }
    });
  }

  private buildAiUpdateData(aiResult: AiAnalysisResult): Partial<PatientVideo> {
    const criteriaScores = aiResult.criteria_scores;
    const updateData: Partial<PatientVideo> = {
      ai_score: aiResult.ai_score ?? undefined,
      angle_landmark: aiResult.angle_landmark as never,
      analyzed_at: aiResult.analyzed_at
        ? new Date(aiResult.analyzed_at)
        : undefined,
    };

    if (criteriaScores && typeof criteriaScores === 'object') {
      updateData.qom_score = criteriaScores.qom_score ?? undefined;
      updateData.criteria_scores = criteriaScores as never;

      if (criteriaScores.alignment !== undefined) {
        updateData.alignment = {
          score: criteriaScores.alignment,
          issues: criteriaScores.issues ?? [],
        } as never;
      }
    }

    if (aiResult.compensation_events !== undefined) {
      updateData.compensatory_movement = aiResult.compensation_events as never;
    }

    return updateData;
  }

  private toAiVideoPath(videoUrl: string) {
    if (videoUrl.includes('patient_uploads')) {
      const parts = videoUrl.split('patient_uploads');
      return `./patient_uploads${parts[1]}`;
    }

    return videoUrl;
  }

  private async assertCanReadVideo(video: PatientVideo, userId: number, userRole: string) {
    if (userRole === RoleEnum.Admin) {
      return;
    }

    if (userRole === RoleEnum.Patient) {
      const patientProfile = await this.getPatientProfileByUserId(userId);
      if (video.patient_id !== patientProfile.id) {
        throw new ForbiddenException('You cannot access another patient video');
      }
      return;
    }

    if (userRole === RoleEnum.PT) {
      const ptProfile = await this.getPtProfileByUserId(userId);
      if (video.pt_id !== ptProfile.id) {
        throw new ForbiddenException('PT can only access assigned patient videos');
      }
      return;
    }

    throw new ForbiddenException('Role is not allowed to access patient videos');
  }

  private async assertCanModifyVideo(video: PatientVideo, userId: number, userRole: string) {
    if (userRole === RoleEnum.Admin) {
      return;
    }

    if (userRole === RoleEnum.Patient) {
      const patientProfile = await this.getPatientProfileByUserId(userId);
      if (video.patient_id !== patientProfile.id) {
        throw new ForbiddenException('You cannot modify another patient video');
      }
      return;
    }

    throw new ForbiddenException('Only the owning patient or admin can modify this video');
  }

  private async assertCanReanalyzeVideo(video: PatientVideo, userId: number, userRole: string) {
    if (userRole === RoleEnum.Admin) {
      return;
    }

    if (userRole === RoleEnum.Patient) {
      const patientProfile = await this.getPatientProfileByUserId(userId);
      if (video.patient_id !== patientProfile.id) {
        throw new ForbiddenException('You cannot reanalyze another patient video');
      }
      return;
    }

    if (userRole === RoleEnum.PT) {
      const ptProfile = await this.getPtProfileByUserId(userId);
      if (video.pt_id !== ptProfile.id) {
        throw new ForbiddenException('PT can only reanalyze assigned patient videos');
      }
      return;
    }

    throw new ForbiddenException('Role is not allowed to reanalyze patient videos');
  }

  private async assertCanAccessProgress(planItemId: number, userId: number, userRole: string) {
    const planItem = await this.planItemRepository.findOne({
      where: { id: planItemId },
      relations: ['planing'],
    });

    if (!planItem?.planing) {
      throw new NotFoundException('Plan item not found');
    }

    if (userRole === RoleEnum.Admin) {
      return;
    }

    if (userRole === RoleEnum.Patient) {
      const patientProfile = await this.getPatientProfileByUserId(userId);
      if (planItem.planing.patient_id !== patientProfile.id) {
        throw new ForbiddenException('You cannot access another patient progress');
      }
      return;
    }

    if (userRole === RoleEnum.PT) {
      const ptProfile = await this.getPtProfileByUserId(userId);
      if (planItem.planing.pt_id !== ptProfile.id) {
        throw new ForbiddenException('PT can only access assigned patient progress');
      }
      return;
    }

    throw new ForbiddenException('Role is not allowed to access progress');
  }

  private async getPatientProfileByUserId(userId: number) {
    const patientProfile = await this.patientRepository.findOne({
      where: { user_id: userId },
    });

    if (!patientProfile) {
      throw new NotFoundException('Patient profile not found for this user');
    }

    return patientProfile;
  }

  private async getPtProfileByUserId(userId: number) {
    const ptProfile = await this.ptRepository.findOne({ where: { user_id: userId } });

    if (!ptProfile) {
      throw new NotFoundException('PT profile not found');
    }

    return ptProfile;
  }

  private async findVideoOrThrow(id: number) {
    const video = await this.patientVideoRepository.findOneBy({ id });

    if (!video) {
      throw new NotFoundException('Video not found');
    }

    return video;
  }

  private normalizeVideo(video: PatientVideo) {
    video.criteria_scores = this.parseJsonField(
      video.criteria_scores,
      'criteria_scores',
      video.id,
    ) as never;
    video.compensatory_movement = this.parseJsonField(
      video.compensatory_movement,
      'compensatory_movement',
      video.id,
    ) as never;
    video.alignment = this.parseJsonField(
      video.alignment,
      'alignment',
      video.id,
    ) as never;
    return video;
  }

  private parseJsonField(value: unknown, fieldName: string, videoId: number) {
    if (typeof value !== 'string') {
      return value;
    }

    try {
      return JSON.parse(value);
    } catch {
      this.logger.warn(
        `Failed to parse ${fieldName} for patient video ${videoId}. Returning the raw value.`,
      );
      return value;
    }
  }
}
