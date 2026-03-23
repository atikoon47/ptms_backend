import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, IsNull } from 'typeorm';
import { PatientVideo } from 'src/patient_video/entities/patient_video.entity';
import { patient } from 'src/patient/entities/patient.entity';
import { planing } from 'src/planing/entities/planing.entity';
import { pt } from 'src/pt/entities/pt.entity';

@Injectable()
export class DashboardService {
  constructor(
    @InjectRepository(PatientVideo)
    private patientVideoRepository: Repository<PatientVideo>,
    @InjectRepository(patient)
    private patientRepository: Repository<patient>,
    @InjectRepository(planing)
    private planingRepository: Repository<planing>,
    @InjectRepository(pt)
    private ptRepository: Repository<pt>,
  ) {}

  async getPatientDashboard(patientId: number) {
    // ตรวจสอบว่ามีคนไข้จริงหรือไม่
    const patientProfile = await this.patientRepository.findOne({
      where: { id: patientId },
      relations: ['user'],
    });

    if (!patientProfile) {
      throw new NotFoundException('Patient not found');
    }

    // ดึงวิดีโอทั้งหมดของคนไข้ เรียงจากใหม่ไปเก่า
    const videos = await this.patientVideoRepository.find({
      where: { patient_id: patientId },
      order: { upload_date: 'DESC' },
      relations: ['planing'],
    });

    const totalSessions = videos.length;

    // หาคะแนน QOM ล่าสุด (วิดีโอแรกที่มี ai_score)
    const latestVideo = videos.find(
      (v) => v.ai_score !== null && v.ai_score !== undefined,
    );
    const latestQomScore = latestVideo?.ai_score ?? null;

    // หาคะแนน Baseline (วิดีโอสุดท้ายที่มี ai_score)
    const baselineVideo = videos
      .slice()
      .reverse()
      .find((v) => v.ai_score !== null && v.ai_score !== undefined);
    const baselineScore = baselineVideo?.ai_score ?? null;

    // คำนวณการพัฒนาจาก baseline
    const improvementFromBaseline =
      latestQomScore !== null && baselineScore !== null
        ? latestQomScore - baselineScore
        : null;

    // สร้างประวัติ QOM
    const qomHistory = videos
      .filter((v) => v.ai_score !== null && v.ai_score !== undefined)
      .map((v) => ({
        date: v.analyzed_at
          ? v.analyzed_at.toISOString().split('T')[0]
          : v.upload_date
            ? v.upload_date.toISOString().split('T')[0]
            : null,
        score: v.ai_score,
        status:
          v.pt_score !== null && v.pt_score !== undefined
            ? 'reviewed'
            : 'pending_review',
      }))
      .reverse();

    // ดึงแผนการรักษาที่ใช้งานอยู่
    let activePlan: { plan_name: string; status: string } | null = null;
    if (videos.length > 0 && videos[0].planing) {
      const plan = videos[0].planing;
      activePlan = {
        plan_name: plan.plan_name ?? 'ไม่มีชื่อแผน',
        status: plan.status ?? 'active',
      };
    }

    return {
      total_sessions: totalSessions,
      latest_qom_score: latestQomScore,
      improvement_from_baseline: improvementFromBaseline,
      qom_history: qomHistory,
      active_plan: activePlan,
    };
  }

  async getPtDashboard(ptUserId: number) {
    // ค้นหาโปรไฟล์นักกายภาพ
    const ptProfile = await this.ptRepository.findOne({
      where: { user_id: ptUserId },
      relations: ['user'],
    });

    if (!ptProfile) {
      throw new NotFoundException('PT not found');
    }

    const ptId = ptProfile.id;

    // นับจำนวนวิดีโอที่รอตรวจ (ยังไม่มี pt_score)
    const pendingReviewsCount = await this.patientVideoRepository.count({
      where: { pt_id: ptId, pt_score: IsNull() },
    });

    // สำหรับแอปพลิเคชัน MVP/Prototype: ให้นักกายภาพเห็นคนไข้ทุกคนในระบบ
    // เพื่อที่จะได้สามารถคลิกเข้าไปจ่าย Plan หรือจัดการได้
    const allPatients = await this.patientRepository.find({
      relations: ['user'],
    });

    // สร้างสรุปข้อมูลคนไข้แต่ละคน
    const patientsSummary = await Promise.all(
      allPatients.map(async (patientProfile) => {
        // ดึงวิดีโอทั้งหมดของคนไข้คนนั้นเพื่อหาคะแนนล่าสุด
        const allPatientVideos = await this.patientVideoRepository.find({
          where: { patient_id: patientProfile.id },
          order: { upload_date: 'DESC' },
        });

        const latestQom =
          allPatientVideos.find(
            (v) => v.ai_score !== null && v.ai_score !== undefined,
          )?.ai_score ?? null;
        const lastUpload =
          allPatientVideos[0]?.upload_date?.toISOString() ?? null;

        // Determine status based on videos
        // - no_videos: patient has no videos yet
        // - pending: has at least one video without pt_score
        // - reviewed: all videos have been reviewed (have pt_score)
        let status: 'no_videos' | 'pending' | 'reviewed';
        if (allPatientVideos.length === 0) {
          status = 'no_videos';
        } else if (
          allPatientVideos.some(
            (v) => v.pt_score === null || v.pt_score === undefined,
          )
        ) {
          status = 'pending';
        } else {
          status = 'reviewed';
        }

        // Calculate average pain level for risk assessment
        const painScores = allPatientVideos
          .filter((v) => v.pain_score !== null && v.pain_score !== undefined)
          .map((v) => v.pain_score);
        const avgPain =
          painScores.length > 0
            ? painScores.reduce((sum, pain) => sum + pain, 0) /
              painScores.length
            : null;

        return {
          patient_id: patientProfile.id,
          name: patientProfile.full_name ?? 'ไม่ทราบชื่อ',
          latest_qom: latestQom,
          last_upload: lastUpload,
          status,
          avg_pain: avgPain,
        };
      }),
    );

    return {
      pending_reviews: pendingReviewsCount,
      total_patients: allPatients.length,
      patients_summary: patientsSummary,
    };
  }
}
