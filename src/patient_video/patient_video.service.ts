import {
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { CreatePatientVideoDto } from './dto/create-patient_video.dto';
import { UpdatePatientVideoDto } from './dto/update-patient_video.dto';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { PatientVideo } from './entities/patient_video.entity';
import { patient } from 'src/patient/entities/patient.entity';
import { planing } from 'src/planing/entities/planing.entity';
import { PlanItem } from 'src/plan_item/entities/plan_item.entity';
import { PtVideo } from 'src/pt_video/entities/pt_video.entity';
import { HttpService } from '@nestjs/axios';
import { ConfigService } from '@nestjs/config';

import FormData from 'form-data';
import * as fs from 'fs';
import { pt } from 'src/pt/entities/pt.entity';
// eslint-disable-next-line @typescript-eslint/no-unused-vars
import { body_part_type } from 'src/enum/body_part_type.enum';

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
  angle_landmark?: any;
  analyzed_at?: string;
  compensation_events?: any;
  error?: string;
}

@Injectable()
export class PatientVideoService {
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
    user_id: number,
    video_url: string,
  ) {
    const patientProfile = await this.patientRepository.findOne({
      where: { user_id },
    });
    if (!patientProfile) {
      throw new NotFoundException('patient profile not found for this user');
    }

    // 1. ดึง pt_id จาก planing ถ้ามี planing_id
    let pt_id: number | undefined = undefined;
    if (createPatientVideoDto.planing_id) {
      const plan = await this.planingRepository.findOne({
        where: { id: createPatientVideoDto.planing_id },
      });
      if (plan) pt_id = plan.pt_id;
    }

    // 2. บันทึก record ก่อน
    const patientVideo = await this.patientVideoRepository.save(
      this.patientVideoRepository.create({
        ...createPatientVideoDto,
        patient_id: patientProfile.id,
        pt_id,
        video_url,
      }),
    );

    // 3. ดึง target_rom จาก pt_video (ผ่าน plan_item)
    let target_rom: number | null = null;
    if (createPatientVideoDto.planing_id) {
      const planItem = await this.planItemRepository.findOne({
        where: {
          planing_id: createPatientVideoDto.planing_id,
          body_part: createPatientVideoDto.body_part as any,
        },
      });
      if (planItem?.pt_video_id) {
        const ptVideo = await this.ptVideoRepository.findOne({
          where: { id: planItem.pt_video_id },
        });
        target_rom = ptVideo?.target_angle
          ? Number(ptVideo.target_angle)
          : null;
      }
    }

    // 4. เรียก FastAPI วิเคราะห์ (ทำใน background - ไม่รอ)
    const aiServiceUrl =
      this.configService.get<string>('AI_SERVICE_URL') ||
      'http://localhost:8000';

    // แปลง absolute path เป็น relative path สำหรับ AI service
    let relativeVideoPath = video_url;
    if (video_url.includes('patient_uploads')) {
      const parts = video_url.split('patient_uploads');
      relativeVideoPath = './patient_uploads' + parts[1];
    }

    // เรียก AI ใน background (ไม่รอ result - return ทันที)
    setImmediate(async () => {
      try {
        const formData = new FormData();
        formData.append('file', fs.createReadStream(relativeVideoPath));
        formData.append('body_part', createPatientVideoDto.body_part);
        if (target_rom) formData.append('target_rom', target_rom.toString());

        console.log('[PatientVideo] Calling FastAPI analyze (async):', {
          aiServiceUrl,
          video_path: relativeVideoPath,
          body_part: createPatientVideoDto.body_part,
          target_rom,
        });

        const aiResult = await this.httpService.axiosRef.post<AiAnalysisResult>(
          `${aiServiceUrl}/analyze`,
          formData,
          {
            headers: formData.getHeaders(),
            timeout: 120000, // 2 minutes
          },
        );

        console.log('[PatientVideo] FastAPI result (async):', aiResult.data);

        // Update ผล AI ลง DB

        const criteriaScores = aiResult.data.criteria_scores;

        const updateData: Partial<PatientVideo> = {
          ai_score: aiResult.data.ai_score ?? undefined,
          angle_landmark: aiResult.data.angle_landmark,
          analyzed_at: aiResult.data.analyzed_at
            ? new Date(aiResult.data.analyzed_at)
            : undefined,
        };

        // Only add QOM fields if criteria_scores exists
        if (criteriaScores && typeof criteriaScores === 'object') {
          updateData.qom_score = criteriaScores.qom_score ?? undefined;
          // eslint-disable-next-line @typescript-eslint/no-unsafe-assignment
          updateData.criteria_scores = criteriaScores as any;

          if (criteriaScores.alignment) {
            (updateData as any).alignment = {
              score: criteriaScores.alignment,
              issues: criteriaScores.issues,
            };
          }

          if (aiResult.data.compensation_events) {
            // eslint-disable-next-line @typescript-eslint/no-unsafe-assignment
            updateData.compensatory_movement =
              aiResult.data.compensation_events as any;
          }
        }

        await this.patientVideoRepository.update(
          patientVideo.id,
          // eslint-disable-next-line @typescript-eslint/no-unsafe-argument
          updateData as any,
        );

        console.log(
          '[PatientVideo] Updated video with AI results (async):',
          patientVideo.id,
        );
      } catch (error: any) {
        console.error('[PatientVideo] Background AI analysis failed:', {
          message: error.message,
          video_id: patientVideo.id,
        });
      }
    });

    // Return ทันที (ไม่รอ AI)
    return this.patientVideoRepository.findOne({
      where: { id: patientVideo.id },
    });
  }

  findAll(patientId?: number, ptId?: number) {
    const where: Record<string, any> = {};
    if (patientId) where.patient_id = patientId;
    if (ptId) where.pt_id = ptId;

    return this.patientVideoRepository.find({
      where,
      order: { upload_date: 'DESC' },
    });
  }

  async findOne(id: number) {
    const video = await this.patientVideoRepository.findOneBy({ id });
    
    // Parse criteria_scores if it's a string (JSON stored as text)
    if (video?.criteria_scores && typeof video.criteria_scores === 'string') {
      try {
        video.criteria_scores = JSON.parse(video.criteria_scores);
      } catch (e) {
        console.error('[PatientVideo] Failed to parse criteria_scores:', e);
      }
    }
    
    // Parse compensatory_movement if it's a string
    if (video?.compensatory_movement && typeof video.compensatory_movement === 'string') {
      try {
        video.compensatory_movement = JSON.parse(video.compensatory_movement);
      } catch (e) {
        console.error('[PatientVideo] Failed to parse compensatory_movement:', e);
      }
    }
    
    // Parse alignment if it's a string
    if (video?.alignment && typeof video.alignment === 'string') {
      try {
        video.alignment = JSON.parse(video.alignment);
      } catch (e) {
        console.error('[PatientVideo] Failed to parse alignment:', e);
      }
    }
    
    return video;
  }

  // progress of patient video by id
  async progressVideo(plan_item_id: number) {
    /*const progress = await this.patientVideoRepository.findOne({ where: { id } });
    const ai_score = progress.ai_score;
    const pt_score = progress.pt_score;
    const progress_score = (ai_score + pt_score) / 2;
    return progress_score;
    const progress = await this.patientVideoRepository.findOne({ where: { id } });*/
    const progress = await this.patientVideoRepository
      .createQueryBuilder('patient_video')
      .select('DATE(patient_video.analyzed_at) AS analyze_date')
      .addSelect('ROUND(AVG(patient_video.ai_score))::int', 'progress')
      .where('patient_video.plan_item_id = :plan_item_id', { plan_item_id })
      .groupBy('DATE(patient_video.analyzed_at)')
      .orderBy('analyze_date')
      .getRawMany();
    return progress;
  }

  update(id: number, updatePatientVideoDto: UpdatePatientVideoDto) {
    return this.patientVideoRepository.update(id, updatePatientVideoDto);
  }

  // Re-analyze video (for testing/demo purposes)
  async reanalyze(id: number) {
    const video = await this.patientVideoRepository.findOne({ where: { id } });
    if (!video) throw new NotFoundException('Video not found');

    // Generate new mock AI score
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
      angle_landmark: mockAngleLandmark as any,
      analyzed_at: new Date(),
      criteria_scores: mockCriteriaScores as any,
    });

    return this.patientVideoRepository.findOne({ where: { id } });
  }

  // ฟังก์ชันใหม่ — เฉพาะ PT review
  async ptReview(
    id: number,
    user_id: number,
    pt_score: number,
    pt_review: string,
  ) {
    // 1. ตรวจว่าเป็น PT จริง
    const ptProfile = await this.ptRepository.findOne({ where: { user_id } });
    if (!ptProfile) throw new NotFoundException('PT profile not found');

    // 2. ตรวจว่า PT คนนี้รับผิดชอบ video นี้
    const video = await this.patientVideoRepository.findOne({ where: { id } });
    if (!video) throw new NotFoundException('Video not found');

    // Allow review if:
    // - video has no pt_id assigned (any PT can review)
    // - OR video's pt_id matches this PT's id
    if (video.pt_id !== null && video.pt_id !== ptProfile.id) {
      throw new ForbiddenException('Not your patient');
    }

    // 3. Update score + review + timestamp
    console.log('[PT Review] Updating video:', {
      id,
      pt_score,
      pt_review,
      ptProfileId: ptProfile.id,
      videoPtId: video.pt_id,
    });

    await this.patientVideoRepository.update(id, {
      pt_score,
      pt_review,
      reviewed_at: new Date(),
    });

    const updated = await this.patientVideoRepository.findOne({
      where: { id },
    });
    console.log('[PT Review] Updated video:', updated);
    return updated;
  }

  async remove(id: number) {
    const patientVideo = await this.patientVideoRepository.findOneBy({ id });
    if (!patientVideo) {
      throw new NotFoundException('patient video not found for this id');
    }
    return this.patientVideoRepository.delete(id);
  }
}
