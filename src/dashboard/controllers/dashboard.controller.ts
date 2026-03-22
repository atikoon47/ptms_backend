import { Controller, Get, Param, UseGuards } from '@nestjs/common';
import { DashboardService } from '../services/dashboard.service';
import {
  ApiBearerAuth,
  ApiOperation,
  ApiTags,
  ApiParam,
} from '@nestjs/swagger';
import { PatientDashboardDto } from '../dto/patient-dashboard.dto';
import { PtDashboardDto } from '../dto/pt-dashboard.dto';
import { JwtAuthGuard } from 'src/auth/guards/jwt-auth.guard';

@Controller('dashboard')
@UseGuards(JwtAuthGuard)
@ApiBearerAuth()
@ApiTags('Dashboard')
export class DashboardController {
  constructor(private readonly dashboardService: DashboardService) {}

  @Get('patient/:patientId')
  @ApiOperation({ summary: 'Get patient dashboard with QOM analytics' })
  @ApiParam({ name: 'patientId', type: Number, description: 'Patient ID' })
  getPatientDashboard(
    @Param('patientId') patientId: number,
  ): Promise<PatientDashboardDto> {
    return this.dashboardService.getPatientDashboard(patientId);
  }

  @Get('pt/:ptUserId')
  @ApiOperation({ summary: 'Get PT dashboard with patient summaries' })
  @ApiParam({ name: 'ptUserId', type: Number, description: 'PT User ID' })
  getPtDashboard(@Param('ptUserId') ptUserId: number): Promise<PtDashboardDto> {
    return this.dashboardService.getPtDashboard(ptUserId);
  }
}
