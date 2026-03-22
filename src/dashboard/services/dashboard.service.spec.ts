import { Test, TestingModule } from '@nestjs/testing';
import { DashboardService } from './dashboard.service';
import { getRepositoryToken } from '@nestjs/typeorm';
import { PatientVideo } from 'src/patient_video/entities/patient_video.entity';
import { patient } from 'src/patient/entities/patient.entity';
import { planing } from 'src/planing/entities/planing.entity';
import { pt } from 'src/pt/entities/pt.entity';
import { NotFoundException } from '@nestjs/common';

describe('DashboardService', () => {
  let service: DashboardService;

  const mockPatientVideoRepository = {
    find: jest.fn(),
    findOne: jest.fn(),
    count: jest.fn(),
    createQueryBuilder: jest.fn(),
  };

  const mockPatientRepository = {
    findOne: jest.fn(),
  };

  const mockPlanningRepository = {
    findOne: jest.fn(),
  };

  const mockPtRepository = {
    findOne: jest.fn(),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        DashboardService,
        {
          provide: getRepositoryToken(PatientVideo),
          useValue: mockPatientVideoRepository,
        },
        {
          provide: getRepositoryToken(patient),
          useValue: mockPatientRepository,
        },
        {
          provide: getRepositoryToken(planing),
          useValue: mockPlanningRepository,
        },
        {
          provide: getRepositoryToken(pt),
          useValue: mockPtRepository,
        },
      ],
    }).compile();

    service = module.get<DashboardService>(DashboardService);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('getPatientDashboard', () => {
    it('should return patient dashboard data with QOM history', async () => {
      const patientId = 1;
      const mockPatient = {
        id: patientId,
        full_name: 'Test Patient',
        user: { id: 1, username: 'testpatient' },
      };

      const mockVideos = [
        {
          id: 1,
          patient_id: patientId,
          ai_score: 85,
          pt_score: null,
          upload_date: new Date('2024-01-03'),
          analyzed_at: new Date('2024-01-03'),
          planing_id: 1,
        },
        {
          id: 2,
          patient_id: patientId,
          ai_score: 80,
          pt_score: 8,
          upload_date: new Date('2024-01-02'),
          analyzed_at: new Date('2024-01-02'),
          planing_id: 1,
        },
        {
          id: 3,
          patient_id: patientId,
          ai_score: 75,
          pt_score: null,
          upload_date: new Date('2024-01-01'),
          analyzed_at: new Date('2024-01-01'),
          planing_id: 1,
        },
      ];

      const mockPlan = { id: 1, plan_name: 'Recovery Plan', status: 'active' };

      mockPatientRepository.findOne.mockResolvedValue(mockPatient);
      mockPatientVideoRepository.find.mockResolvedValue(mockVideos);
      mockPlanningRepository.findOne.mockResolvedValue(mockPlan);

      const result = await service.getPatientDashboard(patientId);

      expect(result).toEqual({
        total_sessions: 3,
        latest_qom_score: 85,
        improvement_from_baseline: 10,
        qom_history: [
          { date: '2024-01-01', score: 75, status: 'pending_review' },
          { date: '2024-01-02', score: 80, status: 'reviewed' },
          { date: '2024-01-03', score: 85, status: 'pending_review' },
        ],
        active_plan: { plan_name: 'Recovery Plan', status: 'active' },
      });
    });

    it('should throw NotFoundException when patient not found', async () => {
      const patientId = 999;

      mockPatientRepository.findOne.mockResolvedValue(null);

      await expect(service.getPatientDashboard(patientId)).rejects.toThrow(
        NotFoundException,
      );
      await expect(service.getPatientDashboard(patientId)).rejects.toThrow(
        'Patient not found',
      );
    });

    it('should return null values when no videos exist', async () => {
      const patientId = 1;
      const mockPatient = { id: patientId, full_name: 'Test Patient' };

      mockPatientRepository.findOne.mockResolvedValue(mockPatient);
      mockPatientVideoRepository.find.mockResolvedValue([]);

      const result = await service.getPatientDashboard(patientId);

      expect(result).toEqual({
        total_sessions: 0,
        latest_qom_score: null,
        improvement_from_baseline: null,
        qom_history: [],
        active_plan: null,
      });
    });

    it('should handle case when no active plan exists', async () => {
      const patientId = 1;
      const mockPatient = { id: patientId, full_name: 'Test Patient' };
      const mockVideos = [
        {
          id: 1,
          patient_id: patientId,
          ai_score: 80,
          pt_score: null,
          upload_date: new Date('2024-01-01'),
          analyzed_at: new Date('2024-01-01'),
          planing_id: null,
        },
      ];

      mockPatientRepository.findOne.mockResolvedValue(mockPatient);
      mockPatientVideoRepository.find.mockResolvedValue(mockVideos);

      const result = await service.getPatientDashboard(patientId);

      expect(result.active_plan).toBeNull();
    });
  });

  describe('getPtDashboard', () => {
    it('should return PT dashboard data with patient summaries', async () => {
      const ptUserId = 1;
      const mockPt = {
        id: 1,
        user_id: ptUserId,
        full_name: 'Dr. PT',
        user: { id: ptUserId, username: 'drpt' },
      };

      const mockVideos = [
        {
          id: 1,
          patient_id: 1,
          pt_id: 1,
          ai_score: 80,
          pt_score: null,
          upload_date: new Date('2024-01-15'),
        },
        {
          id: 2,
          patient_id: 1,
          pt_id: 1,
          ai_score: 75,
          pt_score: 8,
          upload_date: new Date('2024-01-14'),
        },
        {
          id: 3,
          patient_id: 2,
          pt_id: 1,
          ai_score: 70,
          pt_score: null,
          upload_date: new Date('2024-01-13'),
        },
      ];

      const mockPatient1 = { id: 1, full_name: 'John Doe', user: { id: 1 } };
      const mockPatient2 = { id: 2, full_name: 'Jane Smith', user: { id: 2 } };

      mockPtRepository.findOne.mockResolvedValue(mockPt);
      mockPatientVideoRepository.count.mockResolvedValue(2);
      mockPatientVideoRepository.find.mockResolvedValue(mockVideos);
      mockPatientRepository.findOne
        .mockResolvedValueOnce(mockPatient1)
        .mockResolvedValueOnce(mockPatient2);

      const result = await service.getPtDashboard(ptUserId);

      expect(result.pending_reviews).toBe(2);
      expect(result.total_patients).toBe(2);
      expect(result.patients_summary.length).toBe(2);
    });

    it('should throw NotFoundException when PT not found', async () => {
      const ptUserId = 999;

      mockPtRepository.findOne.mockResolvedValue(null);

      await expect(service.getPtDashboard(ptUserId)).rejects.toThrow(
        NotFoundException,
      );
      await expect(service.getPtDashboard(ptUserId)).rejects.toThrow(
        'PT not found',
      );
    });

    it('should return empty data when PT has no patients', async () => {
      const ptUserId = 1;
      const mockPt = { id: 1, user_id: ptUserId };

      mockPtRepository.findOne.mockResolvedValue(mockPt);
      mockPatientVideoRepository.count.mockResolvedValue(0);
      mockPatientVideoRepository.find.mockResolvedValue([]);

      const result = await service.getPtDashboard(ptUserId);

      expect(result).toEqual({
        pending_reviews: 0,
        total_patients: 0,
        patients_summary: [],
      });
    });
  });
});
