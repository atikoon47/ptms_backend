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

const FormData = require('form-data');
import * as fs from 'fs';
import { pt } from 'src/pt/entities/pt.entity';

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

    // 4. เรียก FastAPI วิเคราะห์
    const aiServiceUrl = this.configService.get<string>('AI_SERVICE_URL') || 'http://localhost:8000';
    
    // แปลง absolute path เป็น relative path สำหรับ AI service
    // ตัวอย่าง: C:\...\patient_uploads\patient_video\file.mp4 → ./patient_uploads/patient_video/file.mp4
    let relativeVideoPath = video_url;
    if (video_url.includes('patient_uploads')) {
      const parts = video_url.split('patient_uploads');
      relativeVideoPath = './patient_uploads' + parts[1];
    }

    try {
      const formData = new FormData();
      formData.append('file', fs.createReadStream(relativeVideoPath));
      formData.append('body_part', createPatientVideoDto.body_part);
      if (target_rom) formData.append('target_rom', target_rom.toString());

      // Debug log
      console.log('[PatientVideo] Calling FastAPI analyze:', {
        aiServiceUrl,
        video_path: relativeVideoPath,
        original_path: video_url,
        body_part: createPatientVideoDto.body_part,
        target_rom,
      });

      const aiResult = await this.httpService.axiosRef.post(
        `${aiServiceUrl}/analyze`,
        formData,
        { headers: formData.getHeaders() },
      );

      // Debug log
      console.log('[PatientVideo] FastAPI result:', aiResult.data);

      // 5. Update ผล AI ลง DB
      await this.patientVideoRepository.update(patientVideo.id, {
        ai_score: aiResult.data.ai_score,
        angle_landmark: aiResult.data.angle_landmark,
        analyzed_at: aiResult.data.analyzed_at,
      });
    } catch (error) {
      console.error('[PatientVideo] FastAPI analyze failed:', {
        message: error.message,
        response: error.response?.data,
        status: error.response?.status,
        aiServiceUrl,
        video_path: relativeVideoPath,
      });

      // Re-throw error to prevent saving without AI analysis
      // This ensures data integrity - no video without proper AI analysis
      throw new Error(
        `AI analysis service unavailable at ${aiServiceUrl}. ` +
        `Please ensure the AI service is running: python ai_service/main.py\n` +
        `Error details: ${error.message}`
      );
    }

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

  findOne(id: number) {
    return this.patientVideoRepository.findOneBy({ id });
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

    await this.patientVideoRepository.update(id, {
      ai_score: mockScore,
      angle_landmark: mockAngleLandmark as any,
      analyzed_at: new Date().toISOString(),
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

    const updated = await this.patientVideoRepository.findOne({ where: { id } });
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
