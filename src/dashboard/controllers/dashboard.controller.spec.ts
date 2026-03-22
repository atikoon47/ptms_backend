import { Test, TestingModule } from '@nestjs/testing';
import { DashboardController } from './dashboard.controller';
import { DashboardService } from '../services/dashboard.service';
import { NotFoundException, UnauthorizedException } from '@nestjs/common';

describe('DashboardController', () => {
  let controller: DashboardController;
  let service: DashboardService;

  const mockDashboardService = {
    getPatientDashboard: jest.fn(),
    getPtDashboard: jest.fn(),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [DashboardController],
      providers: [
        {
          provide: DashboardService,
          useValue: mockDashboardService,
        },
      ],
    }).compile();

    controller = module.get<DashboardController>(DashboardController);
    service = module.get<DashboardService>(DashboardService);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });

  describe('getPatientDashboard', () => {
    it('should return patient dashboard data with QOM history', async () => {
      const patientId = 1;
      const expectedData = {
        total_sessions: 5,
        latest_qom_score: 85,
        improvement_from_baseline: 10,
        qom_history: [
          { date: '2024-01-01', score: 75, status: 'reviewed' },
          { date: '2024-01-02', score: 80, status: 'reviewed' },
          { date: '2024-01-03', score: 85, status: 'pending_review' },
        ],
        active_plan: { plan_name: 'Recovery Plan', status: 'active' },
      };

      mockDashboardService.getPatientDashboard.mockResolvedValue(expectedData);

      const result = await controller.getPatientDashboard(patientId);

      expect(result).toEqual(expectedData);
      expect(service.getPatientDashboard).toHaveBeenCalledWith(patientId);
      expect(result.total_sessions).toBeDefined();
      expect(result.qom_history).toBeDefined();
    });

    it('should throw NotFoundException when patient not found', async () => {
      const patientId = 999;

      mockDashboardService.getPatientDashboard.mockRejectedValue(
        new NotFoundException('Patient not found'),
      );

      await expect(controller.getPatientDashboard(patientId)).rejects.toThrow(
        NotFoundException,
      );
    });

    it('should throw UnauthorizedException when user is not authenticated', async () => {
      const patientId = 1;

      mockDashboardService.getPatientDashboard.mockRejectedValue(
        new UnauthorizedException('Unauthorized'),
      );

      await expect(controller.getPatientDashboard(patientId)).rejects.toThrow(
        UnauthorizedException,
      );
    });
  });

  describe('getPtDashboard', () => {
    it('should return PT dashboard data with patient summaries', async () => {
      const ptUserId = 1;
      const expectedData = {
        pending_reviews: 3,
        total_patients: 5,
        patients_summary: [
          {
            patient_id: 1,
            name: 'John Doe',
            latest_qom: 80,
            last_upload: '2024-01-15T10:00:00Z',
          },
          {
            patient_id: 2,
            name: 'Jane Smith',
            latest_qom: 75,
            last_upload: '2024-01-14T09:00:00Z',
          },
        ],
      };

      mockDashboardService.getPtDashboard.mockResolvedValue(expectedData);

      const result = await controller.getPtDashboard(ptUserId);

      expect(result).toEqual(expectedData);
      expect(service.getPtDashboard).toHaveBeenCalledWith(ptUserId);
      expect(result.pending_reviews).toBeDefined();
      expect(result.patients_summary).toBeDefined();
      expect(result.patients_summary.length).toBe(2);
    });

    it('should throw NotFoundException when PT not found', async () => {
      const ptUserId = 999;

      mockDashboardService.getPtDashboard.mockRejectedValue(
        new NotFoundException('PT not found'),
      );

      await expect(controller.getPtDashboard(ptUserId)).rejects.toThrow(
        NotFoundException,
      );
    });

    it('should throw UnauthorizedException when user is not authenticated', async () => {
      const ptUserId = 1;

      mockDashboardService.getPtDashboard.mockRejectedValue(
        new UnauthorizedException('Unauthorized'),
      );

      await expect(controller.getPtDashboard(ptUserId)).rejects.toThrow(
        UnauthorizedException,
      );
    });
  });
});
