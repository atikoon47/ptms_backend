import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsNumber,
  IsOptional,
  IsString,
  ValidateNested,
} from 'class-validator';
import { Type } from 'class-transformer';

export class QomHistoryItem {
  @ApiProperty({ type: String, required: false })
  @IsOptional()
  @IsString()
  date?: string | null;

  @ApiProperty({ type: Number, required: false })
  @IsOptional()
  @IsNumber()
  score?: number | null;

  @ApiProperty()
  @IsString()
  status: string;
}

export class ActivePlan {
  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  plan_name?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  status?: string;
}

export class PatientDashboardDto {
  @ApiProperty()
  @IsNumber()
  total_sessions: number;

  @ApiProperty({ type: Number, required: false })
  @IsOptional()
  @IsNumber()
  latest_qom_score?: number | null;

  @ApiProperty({ type: Number, required: false })
  @IsOptional()
  @IsNumber()
  improvement_from_baseline?: number | null;

  @ApiProperty({ type: [QomHistoryItem] })
  @ValidateNested({ each: true })
  @Type(() => QomHistoryItem)
  qom_history: QomHistoryItem[];

  @ApiProperty({ type: ActivePlan, required: false })
  @IsOptional()
  @ValidateNested()
  @Type(() => ActivePlan)
  active_plan?: ActivePlan | null;
}
